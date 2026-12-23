// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title AuditLedger
/// @notice Append-only, hash-linked audit trail per investigation case.
///         Each block commits to the previous block's hash, so altering or
///         removing any past block breaks verification. Full event payloads
///         stay off-chain; only their keccak256 hash is stored.
contract AuditLedger {
    struct Block {
        uint256 index;
        bytes32 prevHash;
        bytes32 thisHash;
        string eventType;
        bytes32 eventDataHash;
        address investigator;
        uint256 timestamp;
    }

    bytes32 public constant GENESIS_HASH = bytes32(0);

    mapping(string => Block[]) private _blocks;

    event BlockAppended(string indexed caseKey, uint256 index, bytes32 thisHash, address investigator);

    /// @notice Append an event to a case's chain.
    function append(string calldata caseId, string calldata eventType, bytes32 eventDataHash)
        external
        returns (bytes32 thisHash)
    {
        require(bytes(caseId).length > 0, "empty case id");
        require(bytes(eventType).length > 0, "empty event type");

        Block[] storage chain = _blocks[caseId];
        uint256 index = chain.length;
        bytes32 prev = index == 0 ? GENESIS_HASH : chain[index - 1].thisHash;
        uint256 ts = block.timestamp;

        thisHash = _hashBlock(prev, ts, eventType, eventDataHash, msg.sender);
        chain.push(Block(index, prev, thisHash, eventType, eventDataHash, msg.sender, ts));

        emit BlockAppended(caseId, index, thisHash, msg.sender);
    }

    /// @notice Returns all blocks for a case.
    function getBlocks(string calldata caseId) external view returns (Block[] memory) {
        return _blocks[caseId];
    }

    function blockCount(string calldata caseId) external view returns (uint256) {
        return _blocks[caseId].length;
    }

    /// @notice Recomputes every hash and link. Returns valid=false and the first bad index if any mismatch.
    function verify(string calldata caseId) external view returns (bool valid, uint256 firstBadIndex) {
        Block[] storage chain = _blocks[caseId];
        for (uint256 i = 0; i < chain.length; i++) {
            Block storage b = chain[i];
            bytes32 expectedPrev = i == 0 ? GENESIS_HASH : chain[i - 1].thisHash;
            if (b.prevHash != expectedPrev) return (false, i);
            if (b.thisHash != _hashBlock(b.prevHash, b.timestamp, b.eventType, b.eventDataHash, b.investigator)) {
                return (false, i);
            }
        }
        return (true, type(uint256).max);
    }

    function _hashBlock(
        bytes32 prev,
        uint256 ts,
        string memory eventType,
        bytes32 eventDataHash,
        address investigator
    ) internal pure returns (bytes32) {
        return keccak256(abi.encode(prev, ts, eventType, eventDataHash, investigator));
    }
}
