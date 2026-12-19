// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Math} from "@openzeppelin/contracts/utils/math/Math.sol";

interface IEscrowView {
    function contributionOf(address) external view returns (uint256);
    function totalFunded() external view returns (uint256);
    function target() external view returns (uint256);
    function founder() external view returns (address);
}

/// @title ProjectRights — the "share contract".
/// @notice NON-TRANSFERABLE testnet project-right units. Not legal equity, no financial return.
///         Rights are never minted up front: they vest from a monotonic checkpoint of capital
///         actually released to the founder ("rights follow money").
///
///   investorRights(a) = P * C_a / F * R / target
///   founderRights     = Q * R / target
///   P = investorPool, Q = founderPool, C_a = contribution, F = totalFunded, R = released
///
///  Only the escrow that deployed this contract can move the checkpoint, and only upward.
contract ProjectRights {
    IEscrowView public immutable escrow;
    uint256 public immutable investorPool;
    uint256 public immutable founderPool;
    string public name;
    string public constant symbol = "MXR";
    uint8 public constant decimals = 18;

    uint256 public releasedCheckpoint;

    event Checkpoint(uint256 cumulativeReleased);

    error OnlyEscrow();
    error NotMonotonic();
    error NonTransferable();

    constructor(string memory name_, uint256 investorPool_, uint256 founderPool_) {
        escrow = IEscrowView(msg.sender);
        name = name_;
        investorPool = investorPool_;
        founderPool = founderPool_;
    }

    function checkpointReleased(uint256 cumulativeReleased) external {
        if (msg.sender != address(escrow)) revert OnlyEscrow();
        if (cumulativeReleased < releasedCheckpoint || cumulativeReleased > escrow.target()) {
            revert NotMonotonic();
        }
        releasedCheckpoint = cumulativeReleased;
        emit Checkpoint(cumulativeReleased);
    }

    function investorRights(address a) public view returns (uint256) {
        uint256 f = escrow.totalFunded();
        if (f == 0 || releasedCheckpoint == 0) return 0;
        return Math.mulDiv(
            Math.mulDiv(investorPool, escrow.contributionOf(a), f), releasedCheckpoint, escrow.target()
        );
    }

    function founderRights() public view returns (uint256) {
        return Math.mulDiv(founderPool, releasedCheckpoint, escrow.target());
    }

    /// @notice Wallet/explorer-friendly read. Founder can never be an investor (enforced by escrow).
    function balanceOf(address a) external view returns (uint256) {
        return a == escrow.founder() ? founderRights() : investorRights(a);
    }

    /// @notice Upper bound of vested units (sum of individual floors may be slightly lower).
    function totalSupply() external view returns (uint256) {
        return Math.mulDiv(investorPool + founderPool, releasedCheckpoint, escrow.target());
    }

    function transfer(address, uint256) external pure returns (bool) {
        revert NonTransferable();
    }

    function transferFrom(address, address, uint256) external pure returns (bool) {
        revert NonTransferable();
    }

    function approve(address, uint256) external pure returns (bool) {
        revert NonTransferable();
    }
}
