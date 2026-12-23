// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title SchemeRegistry
/// @notice Publishes government scheme eligibility clauses as hashes, each tied to its official source.
///         Anyone can check an eligibility claim against the current clause hash for a scheme.
///         Clause versions are append-only: publishing a new version never overwrites an old one.
contract SchemeRegistry {
    struct Version {
        bytes32 clauseHash;   // hash of the eligibility clause text
        bytes32 sourceHash;   // hash of the official source document (PDF / gazette)
        uint64 publishedAt;
    }

    address public immutable authority;
    mapping(bytes32 => Version[]) private _versions;
    mapping(bytes32 => mapping(bytes32 => bool)) public scamMessageFlagged;

    event SchemeVersionPublished(bytes32 indexed schemeId, uint256 version, bytes32 clauseHash, bytes32 sourceHash);
    event ScamMessageFlagged(bytes32 indexed messageHash, bytes32 indexed schemeId);

    modifier onlyAuthority() {
        require(msg.sender == authority, "not authority");
        _;
    }

    constructor() {
        authority = msg.sender;
    }

    function publishVersion(bytes32 schemeId, bytes32 clauseHash, bytes32 sourceHash) external onlyAuthority returns (uint256 version) {
        require(clauseHash != bytes32(0) && sourceHash != bytes32(0), "empty hash");
        Version[] storage vs = _versions[schemeId];
        vs.push(Version(clauseHash, sourceHash, uint64(block.timestamp)));
        version = vs.length; // 1-based version numbers
        emit SchemeVersionPublished(schemeId, version, clauseHash, sourceHash);
    }

    function latestVersion(bytes32 schemeId) public view returns (uint256 version, Version memory v) {
        uint256 n = _versions[schemeId].length;
        require(n > 0, "unknown scheme");
        return (n, _versions[schemeId][n - 1]);
    }

    /// @notice Checks that an eligibility claim was made against a specific published clause version.
    /// @dev The claim is a hash of (schemeId, version, clauseHash, criteriaHash, result), committed by the applicant or a helper app.
    function verifyClaim(bytes32 schemeId, uint256 version, bytes32 criteriaHash, bool result, bytes32 claimHash)
        external
        view
        returns (bool)
    {
        require(version >= 1 && version <= _versions[schemeId].length, "bad version");
        bytes32 clauseHash = _versions[schemeId][version - 1].clauseHash;
        return keccak256(abi.encode(schemeId, version, clauseHash, criteriaHash, result)) == claimHash;
    }

    /// @notice Flags a scam message hash for a scheme (e.g. fake "apply now" SMS impersonating it).
    function flagScamMessage(bytes32 messageHash, bytes32 schemeId) external onlyAuthority {
        scamMessageFlagged[messageHash][schemeId] = true;
        emit ScamMessageFlagged(messageHash, schemeId);
    }

    /// @notice Returns a specific published version (1-based).
    function versionOf(bytes32 schemeId, uint256 version) external view returns (Version memory) {
        require(version >= 1 && version <= _versions[schemeId].length, "bad version");
        return _versions[schemeId][version - 1];
    }

    function versionCount(bytes32 schemeId) external view returns (uint256) {
        return _versions[schemeId].length;
    }
}
