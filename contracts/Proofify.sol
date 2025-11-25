// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title Proofify - ERC721-based skill/project proof NFTs
/// @notice Reconstructed from uploaded ABI (Proofify.json). Implements minting via client signature verification.

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "@openzeppelin/contracts/utils/cryptography/MessageHashUtils.sol";

/// Custom errors (names match ABI)
error ECDSAInvalidSignature();
error ECDSAInvalidSignatureLength(uint256 length);
error ECDSAInvalidSignatureS(bytes32 s);

error ERC721IncorrectOwner(address sender, uint256 tokenId, address owner);
error ERC721InsufficientApproval(address operator, uint256 tokenId);
error ERC721InvalidApprover(address approver);
error ERC721InvalidOperator(address operator);
error ERC721InvalidOwner(address owner);
error ERC721InvalidReceiver(address receiver);
error ERC721InvalidSender(address sender);
error ERC721NonexistentToken(uint256 tokenId);

contract Proofify is ERC721, Ownable {
    using ECDSA for bytes32;
    using MessageHashUtils for bytes32;

    /// @notice Struct for skill NFT data (matches ABI)
    struct SkillNFT {
        string projectName;
        string description;
        uint256 dateCompleted;
        address clientAddress;
        string metadataURI;
        uint256 mintedAt;
    }

    /// storage that matches ABI getters
    SkillNFT[] public skillNFTs; // skillNFTs(uint256) returns the tuple in ABI
    mapping(address => uint256[]) public freelancerTokens; // freelancerTokens(address,uint256) => tokenId
    mapping(bytes32 => bool) public workCompleted; // workCompleted(bytes32) => bool

    uint256 private _tokenIdCounter;
    uint256 public totalSupply;

    event SkillNFTMinted(
        uint256 indexed tokenId,
        address indexed freelancer,
        address indexed client,
        string projectName,
        string metadataURI
    );

    constructor() ERC721("Proofify", "SKILL") Ownable(msg.sender) {
        // no constructor parameters in ABI
    }

    // -------------------------
    // Read-only helpers (ABI)
    // -------------------------
    function name() public view override returns (string memory) {
        return super.name();
    }

    function symbol() public view override returns (string memory) {
        return super.symbol();
    }

    /// getSkillData(tokenId) -> SkillNFT tuple (ABI)
    function getSkillData(uint256 tokenId) external view returns (SkillNFT memory) {
        if (tokenId >= skillNFTs.length) revert ERC721NonexistentToken(tokenId);
        return skillNFTs[tokenId];
    }

    /// getFreelancerTokens(freelancer) -> uint256[] (ABI)
    function getFreelancerTokens(address freelancer) external view returns (uint256[] memory) {
        return freelancerTokens[freelancer];
    }

    /// getSkillCount(freelancer) -> uint256
    function getSkillCount(address freelancer) external view returns (uint256) {
        return freelancerTokens[freelancer].length;
    }

    /// isWorkCompleted(...) checks whether a particular project data hash has been marked completed
    function isWorkCompleted(
        address freelancer,
        string memory projectName,
        string memory description,
        uint256 dateCompleted,
        string memory metadataURI
    ) public view returns (bool) {
        bytes32 h = _projectHash(freelancer, projectName, description, dateCompleted, metadataURI);
        return workCompleted[h];
    }

    // -------------------------
    // Minting (ABI: mintSkillNFT)
    // -------------------------
    /// @notice Mint a skill NFT. The `signature` should be an Ethereum-signed message
    /// produced by the client approving the freelancer's completed work. The recovered signer
    /// is used as the `clientAddress` stored in the SkillNFT struct.
    function mintSkillNFT(
        address freelancer,
        string memory projectName,
        string memory description,
        uint256 dateCompleted,
        string memory metadataURI,
        bytes calldata signature
    ) external {
        // Validate signature length roughly (r(32) + s(32) + v(1) = 65)
        if (signature.length != 65) revert ECDSAInvalidSignatureLength(signature.length);

        bytes32 h = _projectHash(freelancer, projectName, description, dateCompleted, metadataURI);
        // Recover signer (client)
        address client = _recoverSigner(h, signature);
        if (client == address(0)) revert ECDSAInvalidSignature();

        // mark work completed
        workCompleted[h] = true;

        // create token record
        uint256 tokenId = _tokenIdCounter;
        _tokenIdCounter++;

        SkillNFT memory newSkill = SkillNFT({
            projectName: projectName,
            description: description,
            dateCompleted: dateCompleted,
            clientAddress: client,
            metadataURI: metadataURI,
            mintedAt: block.timestamp
        });

        skillNFTs.push(newSkill);

        // mint NFT to freelancer
        _safeMint(freelancer, tokenId);

        // update freelancerTokens array (matches ABI getter signature)
        freelancerTokens[freelancer].push(tokenId);

        // update totalSupply
        totalSupply += 1;

        emit SkillNFTMinted(tokenId, freelancer, client, projectName, metadataURI);
    }

    // -------------------------
    // Internal helpers
    // -------------------------
    function _projectHash(
        address freelancer,
        string memory projectName,
        string memory description,
        uint256 dateCompleted,
        string memory metadataURI
    ) internal pure returns (bytes32) {
        return keccak256(abi.encodePacked(freelancer, projectName, description, dateCompleted, metadataURI));
    }

    function _recoverSigner(bytes32 rawHash, bytes memory signature) internal pure returns (address) {
        // Convert to the Ethereum Signed Message hash
        bytes32 ethMessage = rawHash.toEthSignedMessageHash();
        // Recover signer directly (ECDSA.recover returns address(0) on failure)
        address signer = ECDSA.recover(ethMessage, signature);
        return signer;
    }

    function _tryRecover(bytes32 hash, bytes memory signature) internal pure returns (address) {
        // Direct call to ECDSA.recover (no try/catch needed for library functions)
        address recovered = ECDSA.recover(hash, signature);
        return recovered;
    }

    // -------------------------
    // Override supportsInterface to match ABI (ERC165)
    // -------------------------
    function supportsInterface(bytes4 interfaceId) public view virtual override returns (bool) {
        return super.supportsInterface(interfaceId);
    }

    // -------------------------
    // The rest of ERC721 (approve / getApproved / transferFrom / safeTransferFrom / setApprovalForAll / balanceOf / ownerOf / tokenURI)
    // are provided by OpenZeppelin ERC721 implementation and match the ABI signatures.
    // -------------------------

    /// tokenURI - default returns metadataURI from stored SkillNFT (if token exists)
    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        if (tokenId >= skillNFTs.length) revert ERC721NonexistentToken(tokenId);
        return skillNFTs[tokenId].metadataURI;
    }

    // Optional: allow owner to burn (not in ABI) - omitted to keep ABI-compatible surface minimal.
}
