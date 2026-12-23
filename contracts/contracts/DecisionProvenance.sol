// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import {MessageHashUtils} from "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";

/// @title DecisionProvenance
/// @notice Records AI decisions (fraud scores, SAR narratives) with the model that made them.
///         Each record must be signed by an authorized signer over (inputHash, outputHash, modelHash),
///         so auditors can later prove which model produced which decision.
contract DecisionProvenance {
    struct Model {
        bool registered;
        string version;
    }

    struct Decision {
        bytes32 inputHash;
        bytes32 outputHash;
        bytes32 modelHash;
        address signer;
        uint256 timestamp;
    }

    address public immutable owner;
    mapping(address => bool) public isSigner;
    mapping(bytes32 => Model) public models;
    Decision[] private _decisions;

    event SignerSet(address indexed signer, bool enabled);
    event ModelRegistered(bytes32 indexed modelHash, string version);
    event DecisionRecorded(uint256 indexed id, bytes32 indexed modelHash, bytes32 inputHash, bytes32 outputHash, address signer);

    modifier onlyOwner() {
        require(msg.sender == owner, "not owner");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function setSigner(address signer, bool enabled) external onlyOwner {
        isSigner[signer] = enabled;
        emit SignerSet(signer, enabled);
    }

    function registerModel(bytes32 modelHash, string calldata version) external onlyOwner {
        require(!models[modelHash].registered, "model already registered");
        models[modelHash] = Model(true, version);
        emit ModelRegistered(modelHash, version);
    }

    /// @param signature EIP-191 signature by an authorized signer over keccak256(abi.encode(inputHash, outputHash, modelHash))
    function recordDecision(bytes32 inputHash, bytes32 outputHash, bytes32 modelHash, bytes calldata signature)
        external
        returns (uint256 id)
    {
        require(models[modelHash].registered, "unknown model");
        bytes32 digest = keccak256(abi.encode(inputHash, outputHash, modelHash));
        address signer = ECDSA.recover(MessageHashUtils.toEthSignedMessageHash(digest), signature);
        require(isSigner[signer], "unauthorized signer");

        id = _decisions.length;
        _decisions.push(Decision(inputHash, outputHash, modelHash, signer, block.timestamp));
        emit DecisionRecorded(id, modelHash, inputHash, outputHash, signer);
    }

    function decisionCount() external view returns (uint256) {
        return _decisions.length;
    }

    function getDecision(uint256 id) external view returns (Decision memory) {
        return _decisions[id];
    }
}
