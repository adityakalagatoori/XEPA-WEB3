// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title MuleAlertNetwork
/// @notice Consortium of banks sharing mule-account warnings without sharing customer data.
///         Accounts are identified by salted hashes. An account is Confirmed once `threshold`
///         distinct member banks report it. Members stake to report; reports later found wrong
///         are slashed on appeal.
contract MuleAlertNetwork {
    enum Status { None, Flagged, Confirmed, Appealed, Cleared }

    struct Account {
        Status status;
        uint32 reportCount;
    }

    struct Report {
        address bank;
        bytes32 evidenceHash; // hash of off-chain evidence bundle (features, SHAP output)
        bytes32 modelHash;    // hash of the model version that produced the flag
    }

    address public immutable governance;
    uint256 public immutable minStake;
    uint256 public immutable slashAmount;
    uint32 public immutable threshold;

    mapping(address => bool) public isMember;
    mapping(address => uint256) public stakeOf;
    mapping(bytes32 => Account) public accounts;
    mapping(bytes32 => Report[]) private _reports;
    mapping(bytes32 => mapping(address => bool)) public hasReported;

    event MemberAdded(address indexed bank);
    event Staked(address indexed bank, uint256 amount);
    event AccountReported(bytes32 indexed accountHash, address indexed bank, bytes32 evidenceHash, bytes32 modelHash);
    event AccountConfirmed(bytes32 indexed accountHash, uint32 reportCount);
    event AppealFiled(bytes32 indexed accountHash, address indexed by);
    event AppealResolved(bytes32 indexed accountHash, bool upheld, uint256 totalSlashed);

    modifier onlyGovernance() {
        require(msg.sender == governance, "not governance");
        _;
    }

    modifier onlyMember() {
        require(isMember[msg.sender], "not a member");
        _;
    }

    /// @param _governance Address that decides appeals and manages membership. Use a multisig (e.g. 2-of-3) in production.
    constructor(address _governance, uint32 _threshold, uint256 _minStake, uint256 _slashAmount) {
        require(_governance != address(0), "zero governance");
        require(_threshold >= 2, "threshold must be >= 2");
        governance = _governance;
        threshold = _threshold;
        minStake = _minStake;
        slashAmount = _slashAmount;
    }

    function addMember(address bank) external onlyGovernance {
        isMember[bank] = true;
        emit MemberAdded(bank);
    }

    function stake() external payable onlyMember {
        stakeOf[msg.sender] += msg.value;
        emit Staked(msg.sender, msg.value);
    }

    /// @notice Report a suspected mule account. Requires minimum stake and one report per bank per account.
    function reportAccount(bytes32 accountHash, bytes32 evidenceHash, bytes32 modelHash) external onlyMember {
        require(stakeOf[msg.sender] >= minStake, "insufficient stake");
        require(!hasReported[accountHash][msg.sender], "already reported");
        require(accounts[accountHash].status != Status.Appealed, "account under appeal");

        hasReported[accountHash][msg.sender] = true;
        _reports[accountHash].push(Report(msg.sender, evidenceHash, modelHash));
        Account storage acc = accounts[accountHash];
        acc.reportCount += 1;
        if (acc.status == Status.None || acc.status == Status.Cleared) {
            acc.status = Status.Flagged;
        }
        emit AccountReported(accountHash, msg.sender, evidenceHash, modelHash);

        if (acc.status == Status.Flagged && acc.reportCount >= threshold) {
            acc.status = Status.Confirmed;
            emit AccountConfirmed(accountHash, acc.reportCount);
        }
    }

    /// @notice A member bank files an appeal on its customer's behalf. Customers appeal only through their bank.
    function fileAppeal(bytes32 accountHash) external onlyMember {
        Account storage acc = accounts[accountHash];
        require(acc.status == Status.Flagged || acc.status == Status.Confirmed, "nothing to appeal");
        acc.status = Status.Appealed;
        emit AppealFiled(accountHash, msg.sender);
    }

    /// @notice Governance decides an appeal. If the flag was wrong (upheld = false),
    ///         every reporting bank loses `slashAmount` (capped at its stake) to governance
    ///         and the account is cleared. If upheld, the account is re-confirmed.
    function resolveAppeal(bytes32 accountHash, bool upheld) external onlyGovernance {
        Account storage acc = accounts[accountHash];
        require(acc.status == Status.Appealed, "no open appeal");

        uint256 totalSlashed;
        if (upheld) {
            acc.status = Status.Confirmed;
        } else {
            acc.status = Status.Cleared;
            Report[] storage rs = _reports[accountHash];
            for (uint256 i = 0; i < rs.length; i++) {
                address bank = rs[i].bank;
                uint256 cut = stakeOf[bank] < slashAmount ? stakeOf[bank] : slashAmount;
                stakeOf[bank] -= cut;
                totalSlashed += cut;
            }
            if (totalSlashed > 0) {
                (bool ok, ) = governance.call{value: totalSlashed}("");
                require(ok, "transfer failed");
            }
        }
        emit AppealResolved(accountHash, upheld, totalSlashed);
    }

    function reportsFor(bytes32 accountHash) external view returns (Report[] memory) {
        return _reports[accountHash];
    }
}
