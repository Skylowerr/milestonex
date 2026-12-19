// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IERC20Permit} from "@openzeppelin/contracts/token/ERC20/extensions/IERC20Permit.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {ProjectRights} from "./ProjectRights.sol";

/// @title MilestoneEscrow — the "payment contract" for ONE project.
/// @notice Funding -> Active -> Review -> (Active | Completed), any of them -> Cancelled.
///
///  Investor protection
///   - Capital sits here; the founder has no withdraw function.
///   - Each tranche is released only through a milestone review.
///   - Missed submission deadline, rejected milestone, or failed funding => Cancelled =>
///     every backer pulls back the UNRELEASED part pro-rata (once).
///  Founder protection
///   - Released tranches and the rights vested with them are final.
///   - A yes-majority can always be finalized, even after the review window.
///   - Optional Optimistic mode: if nobody objects by majority, silence does not kill the project.
///  Rights follow money
///   - ProjectRights vests from the cumulative released amount, updated atomically with payment.
///
///  Monad: one escrow + rights per project (disjoint storage) so different campaigns
///  parallelize; all windows use block.timestamp (300 ms blocks).
contract MilestoneEscrow is ReentrancyGuard {
    using SafeERC20 for IERC20;

    enum State {
        Funding,
        Active,
        Review,
        Completed,
        Cancelled
    }

    /// Majority: release needs > 50% of funded weight voting yes (else cancel at window end).
    /// Optimistic: at window end, release unless no > yes (silence = approval).
    enum ApprovalMode {
        Majority,
        Optimistic
    }

    enum MilestoneStatus {
        Pending,
        Review,
        Released,
        Rejected
    }

    struct Milestone {
        uint256 amount;
        uint64 submitDeadline;
        uint64 reviewEnd;
        MilestoneStatus status;
        bytes32 evidenceHash;
        string evidenceURI;
        uint256 yesWeight;
        uint256 noWeight;
    }

    struct Config {
        string name;
        string metadataURI;
        address founder;
        IERC20 asset;
        uint256 target;
        uint64 fundingDeadline;
        uint64 reviewWindow;
        ApprovalMode mode;
        uint256 investorPool;
        uint256 founderPool;
        uint256[] amounts;
        uint64[] submitDeadlines;
    }

    IERC20 public immutable asset;
    ProjectRights public immutable rights;
    address public immutable founder;
    uint256 public immutable target;
    uint64 public immutable fundingDeadline;
    uint64 public immutable reviewWindow;
    ApprovalMode public immutable mode;

    string public name;
    string public metadataURI;

    State public state;
    uint256 public totalFunded;
    uint256 public totalReleased;
    uint256 public totalRefunded;
    uint256 public currentMilestone;
    uint256 public backerCount;

    Milestone[] internal _milestones;
    mapping(address => uint256) public contributionOf;
    mapping(address => bool) public refunded;
    mapping(uint256 => mapping(address => bool)) public hasVoted;

    event Funded(address indexed backer, uint256 accepted, uint256 totalFunded);
    event StateChanged(State state);
    event MilestoneSubmitted(
        uint256 indexed index, bytes32 evidenceHash, string evidenceURI, uint64 reviewEnd
    );
    event Voted(uint256 indexed index, address indexed backer, bool approve, uint256 weight);
    event MilestoneReleased(uint256 indexed index, uint256 amount, uint256 totalReleased);
    event MilestoneRejected(uint256 indexed index);
    event RefundClaimed(address indexed backer, uint256 amount);

    error InvalidConfig();
    error WrongState();
    error NotFounder();
    error FounderCannotFund();
    error FundingClosed();
    error ZeroAmount();
    error TargetReached();
    error DeadlinePassed();
    error NotExpired();
    error VotingClosed();
    error VotingOpen();
    error NotBacker();
    error AlreadyVoted();
    error NothingToRefund();

    modifier onlyFounder() {
        if (msg.sender != founder) revert NotFounder();
        _;
    }

    modifier inState(State s) {
        if (state != s) revert WrongState();
        _;
    }

    constructor(Config memory c) {
        uint256 n = c.amounts.length;
        if (
            n == 0 || n != c.submitDeadlines.length || c.founder == address(0)
                || address(c.asset) == address(0) || c.target == 0 || c.reviewWindow == 0
                || c.fundingDeadline <= block.timestamp || c.investorPool == 0
        ) revert InvalidConfig();

        uint256 sum;
        for (uint256 i; i < n; ++i) {
            uint64 minDeadline = i == 0 ? c.fundingDeadline + 1 : c.submitDeadlines[i - 1] + c.reviewWindow;
            if (c.amounts[i] == 0 || c.submitDeadlines[i] < minDeadline) revert InvalidConfig();
            sum += c.amounts[i];
            _milestones.push(
                Milestone({
                    amount: c.amounts[i],
                    submitDeadline: c.submitDeadlines[i],
                    reviewEnd: 0,
                    status: MilestoneStatus.Pending,
                    evidenceHash: bytes32(0),
                    evidenceURI: "",
                    yesWeight: 0,
                    noWeight: 0
                })
            );
        }
        if (sum != c.target) revert InvalidConfig();

        name = c.name;
        metadataURI = c.metadataURI;
        founder = c.founder;
        asset = c.asset;
        target = c.target;
        fundingDeadline = c.fundingDeadline;
        reviewWindow = c.reviewWindow;
        mode = c.mode;
        // Deployed here => this escrow is its only controller, no front-runnable init.
        rights = new ProjectRights(string.concat(c.name, " Rights"), c.investorPool, c.founderPool);
    }

    // ─────────────────────────────── Funding ───────────────────────────────

    function fund(uint256 amount) external nonReentrant returns (uint256) {
        return _fund(amount);
    }

    /// @notice One-transaction funding with an EIP-2612 permit (no separate approve).
    function fundWithPermit(uint256 amount, uint256 deadline, uint8 v, bytes32 r, bytes32 s)
        external
        nonReentrant
        returns (uint256)
    {
        // try/catch: a front-run permit must not block funding if allowance already exists.
        try IERC20Permit(address(asset)).permit(msg.sender, address(this), amount, deadline, v, r, s) {}
            catch {}
        return _fund(amount);
    }

    function _fund(uint256 amount) internal returns (uint256 accepted) {
        if (state != State.Funding) revert WrongState();
        if (block.timestamp >= fundingDeadline) revert FundingClosed();
        if (msg.sender == founder) revert FounderCannotFund();
        if (amount == 0) revert ZeroAmount();
        uint256 remaining = target - totalFunded;
        if (remaining == 0) revert TargetReached();
        accepted = amount < remaining ? amount : remaining; // never oversubscribe; take only what fits

        if (contributionOf[msg.sender] == 0) backerCount++;
        contributionOf[msg.sender] += accepted;
        totalFunded += accepted;
        if (totalFunded == target) _setState(State.Active); // weights frozen from here on

        asset.safeTransferFrom(msg.sender, address(this), accepted);
        emit Funded(msg.sender, accepted, totalFunded);
    }

    // ────────────────────────────── Milestones ─────────────────────────────

    function submitMilestone(bytes32 evidenceHash, string calldata evidenceURI)
        external
        onlyFounder
        inState(State.Active)
    {
        Milestone storage m = _milestones[currentMilestone];
        if (block.timestamp > m.submitDeadline) revert DeadlinePassed();
        m.status = MilestoneStatus.Review;
        m.evidenceHash = evidenceHash;
        m.evidenceURI = evidenceURI;
        m.reviewEnd = uint64(block.timestamp) + reviewWindow;
        _setState(State.Review);
        emit MilestoneSubmitted(currentMilestone, evidenceHash, evidenceURI, m.reviewEnd);
    }

    function vote(bool approve) external inState(State.Review) {
        uint256 i = currentMilestone;
        Milestone storage m = _milestones[i];
        if (block.timestamp >= m.reviewEnd) revert VotingClosed();
        uint256 w = contributionOf[msg.sender];
        if (w == 0) revert NotBacker();
        if (hasVoted[i][msg.sender]) revert AlreadyVoted();
        hasVoted[i][msg.sender] = true;
        if (approve) m.yesWeight += w;
        else m.noWeight += w;
        emit Voted(i, msg.sender, approve, w);
    }

    /// @notice Anyone may finalize.
    ///  - yes > 50% of funded weight  => release (any time, even after the window)
    ///  - no  > 50% of funded weight  => cancel  (any time)
    ///  - otherwise only after the window: Majority => cancel; Optimistic => release unless no > yes
    function finalizeMilestone() external nonReentrant inState(State.Review) {
        uint256 i = currentMilestone;
        Milestone storage m = _milestones[i];

        bool release;
        if (m.yesWeight * 2 > totalFunded) {
            release = true;
        } else if (m.noWeight * 2 > totalFunded) {
            release = false;
        } else {
            if (block.timestamp < m.reviewEnd) revert VotingOpen();
            release = mode == ApprovalMode.Optimistic && m.yesWeight >= m.noWeight;
        }

        if (!release) {
            m.status = MilestoneStatus.Rejected;
            _setState(State.Cancelled);
            emit MilestoneRejected(i);
            return;
        }

        // Effects
        m.status = MilestoneStatus.Released;
        totalReleased += m.amount;
        currentMilestone = i + 1;
        _setState(currentMilestone == _milestones.length ? State.Completed : State.Active);
        // Interactions — payment and rights checkpoint are atomic: any failure reverts all.
        rights.checkpointReleased(totalReleased);
        asset.safeTransfer(founder, m.amount);
        emit MilestoneReleased(i, m.amount, totalReleased);
    }

    /// @notice Anyone may cancel an expired campaign: funding failed, or the founder missed
    ///         the current milestone's submission deadline.
    function cancelExpired() external {
        if (state == State.Funding) {
            if (block.timestamp < fundingDeadline) revert NotExpired();
        } else if (state == State.Active) {
            if (block.timestamp <= _milestones[currentMilestone].submitDeadline) revert NotExpired();
        } else {
            revert WrongState();
        }
        _setState(State.Cancelled);
    }

    // ─────────────────────────────── Refunds ───────────────────────────────

    /// @notice Pull refund of the unreleased share: C * (F - R) / F. Once per backer.
    function claimRefund() external nonReentrant inState(State.Cancelled) {
        uint256 amount = refundableOf(msg.sender);
        if (amount == 0) revert NothingToRefund();
        refunded[msg.sender] = true;
        totalRefunded += amount;
        asset.safeTransfer(msg.sender, amount);
        emit RefundClaimed(msg.sender, amount);
    }

    // ──────────────────────────────── Views ────────────────────────────────

    function refundableOf(address backer) public view returns (uint256) {
        if (state != State.Cancelled || refunded[backer] || totalFunded == 0) return 0;
        return (contributionOf[backer] * (totalFunded - totalReleased)) / totalFunded;
    }

    function milestoneCount() external view returns (uint256) {
        return _milestones.length;
    }

    function getMilestone(uint256 i) external view returns (Milestone memory) {
        return _milestones[i];
    }

    function getMilestones() external view returns (Milestone[] memory) {
        return _milestones;
    }

    function _setState(State s) internal {
        state = s;
        emit StateChanged(s);
    }
}
