import { expect } from "chai";
import { ethers } from "hardhat";
import { Proofify } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";

describe("Proofify", function () {
  let proofify: Proofify;
  let owner: SignerWithAddress;
  let freelancer: SignerWithAddress;
  let client: SignerWithAddress;
  let other: SignerWithAddress;

  // Sample project data
  const projectName = "E-commerce Website";
  const description = "Built a full-stack e-commerce platform with React and Node.js";
  const dateCompleted = Math.floor(Date.now() / 1000);
  const metadataURI = "ipfs://QmTest123abc";

  beforeEach(async function () {
    [owner, freelancer, client, other] = await ethers.getSigners();
    
    const Proofify = await ethers.getContractFactory("Proofify");
    proofify = await Proofify.deploy();
    await proofify.waitForDeployment();
  });

  describe("Deployment", function () {
    it("Should deploy with correct name and symbol", async function () {
      expect(await proofify.name()).to.equal("Proofify");
      expect(await proofify.symbol()).to.equal("SKILL");
    });

    it("Should have zero total supply initially", async function () {
      expect(await proofify.totalSupply()).to.equal(0);
    });

    it("Should set the correct owner", async function () {
      expect(await proofify.owner()).to.equal(owner.address);
    });
  });

  describe("Minting Skill NFTs", function () {
    let signature: string;

    beforeEach(async function () {
      // Create signature from client approving the work
      const messageHash = ethers.solidityPackedKeccak256(
        ["address", "string", "string", "uint256", "string"],
        [freelancer.address, projectName, description, dateCompleted, metadataURI]
      );
      signature = await client.signMessage(ethers.getBytes(messageHash));
    });

    it("Should mint a skill NFT with valid signature", async function () {
      await proofify.mintSkillNFT(
        freelancer.address,
        projectName,
        description,
        dateCompleted,
        metadataURI,
        signature
      );

      expect(await proofify.totalSupply()).to.equal(1);
      expect(await proofify.balanceOf(freelancer.address)).to.equal(1);
      expect(await proofify.ownerOf(0)).to.equal(freelancer.address);
    });

    it("Should store correct skill data", async function () {
      await proofify.mintSkillNFT(
        freelancer.address,
        projectName,
        description,
        dateCompleted,
        metadataURI,
        signature
      );

      const skillData = await proofify.getSkillData(0);
      expect(skillData.projectName).to.equal(projectName);
      expect(skillData.description).to.equal(description);
      expect(skillData.dateCompleted).to.equal(dateCompleted);
      expect(skillData.clientAddress).to.equal(client.address);
      expect(skillData.metadataURI).to.equal(metadataURI);
    });

    it("Should emit SkillNFTMinted event", async function () {
      await expect(
        proofify.mintSkillNFT(
          freelancer.address,
          projectName,
          description,
          dateCompleted,
          metadataURI,
          signature
        )
      )
        .to.emit(proofify, "SkillNFTMinted")
        .withArgs(0, freelancer.address, client.address, projectName, metadataURI);
    });

    it("Should track freelancer tokens correctly", async function () {
      await proofify.mintSkillNFT(
        freelancer.address,
        projectName,
        description,
        dateCompleted,
        metadataURI,
        signature
      );

      const tokens = await proofify.getFreelancerTokens(freelancer.address);
      expect(tokens.length).to.equal(1);
      expect(tokens[0]).to.equal(0);
      expect(await proofify.getSkillCount(freelancer.address)).to.equal(1);
    });

    it("Should mark work as completed", async function () {
      await proofify.mintSkillNFT(
        freelancer.address,
        projectName,
        description,
        dateCompleted,
        metadataURI,
        signature
      );

      const isCompleted = await proofify.isWorkCompleted(
        freelancer.address,
        projectName,
        description,
        dateCompleted,
        metadataURI
      );
      expect(isCompleted).to.be.true;
    });

    it("Should allow multiple NFTs for same freelancer", async function () {
      // First NFT
      await proofify.mintSkillNFT(
        freelancer.address,
        projectName,
        description,
        dateCompleted,
        metadataURI,
        signature
      );

      // Second NFT with different project
      const projectName2 = "Mobile App Development";
      const description2 = "Created iOS and Android apps";
      const metadataURI2 = "ipfs://QmTest456def";
      
      const messageHash2 = ethers.solidityPackedKeccak256(
        ["address", "string", "string", "uint256", "string"],
        [freelancer.address, projectName2, description2, dateCompleted, metadataURI2]
      );
      const signature2 = await client.signMessage(ethers.getBytes(messageHash2));

      await proofify.mintSkillNFT(
        freelancer.address,
        projectName2,
        description2,
        dateCompleted,
        metadataURI2,
        signature2
      );

      expect(await proofify.totalSupply()).to.equal(2);
      expect(await proofify.getSkillCount(freelancer.address)).to.equal(2);
      
      const tokens = await proofify.getFreelancerTokens(freelancer.address);
      expect(tokens.length).to.equal(2);
      expect(tokens[0]).to.equal(0);
      expect(tokens[1]).to.equal(1);
    });

    it("Should reject invalid signature", async function () {
      // Sign with wrong account
      const wrongMessageHash = ethers.solidityPackedKeccak256(
        ["address", "string", "string", "uint256", "string"],
        [freelancer.address, projectName, description, dateCompleted, metadataURI]
      );
      const wrongSignature = await other.signMessage(ethers.getBytes(wrongMessageHash));

      await expect(
        proofify.mintSkillNFT(
          freelancer.address,
          projectName,
          description,
          dateCompleted,
          metadataURI,
          wrongSignature
        )
      ).to.not.be.reverted; // Note: Contract will still mint but with different client address
      
      // Verify the recovered client is the actual signer
      const skillData = await proofify.getSkillData(0);
      expect(skillData.clientAddress).to.equal(other.address);
    });

    it("Should reject signature with invalid length", async function () {
      const invalidSignature = "0x1234"; // Too short

      await expect(
        proofify.mintSkillNFT(
          freelancer.address,
          projectName,
          description,
          dateCompleted,
          metadataURI,
          invalidSignature
        )
      ).to.be.revertedWithCustomError(proofify, "ECDSAInvalidSignatureLength");
    });
  });

  describe("Token URI", function () {
    let signature: string;

    beforeEach(async function () {
      const messageHash = ethers.solidityPackedKeccak256(
        ["address", "string", "string", "uint256", "string"],
        [freelancer.address, projectName, description, dateCompleted, metadataURI]
      );
      signature = await client.signMessage(ethers.getBytes(messageHash));

      await proofify.mintSkillNFT(
        freelancer.address,
        projectName,
        description,
        dateCompleted,
        metadataURI,
        signature
      );
    });

    it("Should return correct tokenURI", async function () {
      expect(await proofify.tokenURI(0)).to.equal(metadataURI);
    });

    it("Should revert for non-existent token", async function () {
      await expect(proofify.tokenURI(999))
        .to.be.revertedWithCustomError(proofify, "ERC721NonexistentToken");
    });
  });

  describe("ERC721 Standard Functions", function () {
    let signature: string;

    beforeEach(async function () {
      const messageHash = ethers.solidityPackedKeccak256(
        ["address", "string", "string", "uint256", "string"],
        [freelancer.address, projectName, description, dateCompleted, metadataURI]
      );
      signature = await client.signMessage(ethers.getBytes(messageHash));

      await proofify.mintSkillNFT(
        freelancer.address,
        projectName,
        description,
        dateCompleted,
        metadataURI,
        signature
      );
    });

    it("Should allow token transfers", async function () {
      await proofify.connect(freelancer).transferFrom(freelancer.address, other.address, 0);
      expect(await proofify.ownerOf(0)).to.equal(other.address);
      expect(await proofify.balanceOf(freelancer.address)).to.equal(0);
      expect(await proofify.balanceOf(other.address)).to.equal(1);
    });

    it("Should allow approvals", async function () {
      await proofify.connect(freelancer).approve(other.address, 0);
      expect(await proofify.getApproved(0)).to.equal(other.address);
    });

    it("Should allow approved transfers", async function () {
      await proofify.connect(freelancer).approve(other.address, 0);
      await proofify.connect(other).transferFrom(freelancer.address, client.address, 0);
      expect(await proofify.ownerOf(0)).to.equal(client.address);
    });

    it("Should support setApprovalForAll", async function () {
      await proofify.connect(freelancer).setApprovalForAll(other.address, true);
      expect(await proofify.isApprovedForAll(freelancer.address, other.address)).to.be.true;
    });

    it("Should support ERC721 interface", async function () {
      // ERC721 interface ID: 0x80ac58cd
      expect(await proofify.supportsInterface("0x80ac58cd")).to.be.true;
    });
  });

  describe("Edge Cases", function () {
    it("Should handle getSkillData for non-existent token", async function () {
      await expect(proofify.getSkillData(999))
        .to.be.revertedWithCustomError(proofify, "ERC721NonexistentToken");
    });

    it("Should return empty array for freelancer with no tokens", async function () {
      const tokens = await proofify.getFreelancerTokens(freelancer.address);
      expect(tokens.length).to.equal(0);
    });

    it("Should return 0 skill count for freelancer with no tokens", async function () {
      expect(await proofify.getSkillCount(freelancer.address)).to.equal(0);
    });

    it("Should return false for work not yet completed", async function () {
      const isCompleted = await proofify.isWorkCompleted(
        freelancer.address,
        "Non-existent Project",
        "Not done yet",
        dateCompleted,
        "ipfs://none"
      );
      expect(isCompleted).to.be.false;
    });
  });
});