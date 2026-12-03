const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("GaleriKulinerNFT (ERC-721 + AccessControl)", function () {
  let contract;
  let admin, curator2, creator, buyer, unauthorized;
  const CURATOR_ROLE = ethers.keccak256(ethers.toUtf8Bytes("CURATOR_ROLE"));

  beforeEach(async function () {
    [admin, curator2, creator, buyer, unauthorized] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("GaleriKulinerNFT");
    contract = await Factory.deploy(admin.address);
    await contract.waitForDeployment();
  });

  it("1. Deploy & inisialisasi nama, simbol, serta peran admin dan kurator", async function () {
    expect(await contract.name()).to.equal("Galeri Kuliner Kaltim NFT");
    expect(await contract.symbol()).to.equal("GKKNFT");
    const DEFAULT_ADMIN_ROLE = await contract.DEFAULT_ADMIN_ROLE();
    expect(await contract.hasRole(DEFAULT_ADMIN_ROLE, admin.address)).to.equal(true);
    expect(await contract.hasRole(CURATOR_ROLE, admin.address)).to.equal(true);
    expect(await contract.totalMinted()).to.equal(0n);
  });

  it("2. Minting sah oleh kurator & verifikasi ownerOf, tokenURI, creator, dan works", async function () {
    const uri = "ipfs://bafybeigtestmetadatacid001";
    const tx = await contract.mintWork(buyer.address, creator.address, "WORK-NB-001", "nasi_bekepor", uri);
    await tx.wait();

    expect(await contract.totalMinted()).to.equal(1n);
    expect(await contract.ownerOf(1)).to.equal(buyer.address);
    expect(await contract.tokenURI(1)).to.equal(uri);
    const work = await contract.getWorkByTokenId(1);
    expect(work.workId).to.equal("WORK-NB-001");
    expect(work.dishCategory).to.equal("nasi_bekepor");
    expect(work.creator).to.equal(creator.address);
    expect(work.tokenURI).to.equal(uri);
    expect(work.exists).to.equal(true);
  });

  it("3. Pemancaran event WorkPublished dengan argumen yang tepat", async function () {
    const uri = "ipfs://bafybeigtestmetadatacid002";
    await expect(
      contract.mintWork(buyer.address, creator.address, "WORK-AC-001", "ayam_cincane", uri)
    )
      .to.emit(contract, "WorkPublished")
      .withArgs(1n, "WORK-AC-001", "ayam_cincane", creator.address, buyer.address, uri);
  });

  it("4. Penolakan mint oleh akun non-kurator (revert AccessControl)", async function () {
    await expect(
      contract
        .connect(unauthorized)
        .mintWork(buyer.address, creator.address, "WORK-GR-001", "gence_ruan", "ipfs://cid")
    ).to.be.revertedWithCustomError(contract, "AccessControlUnauthorizedAccount");
  });

  it("5. Penolakan duplikasi workId yang sama (revert WorkIdAlreadyPublished)", async function () {
    await contract.mintWork(buyer.address, creator.address, "WORK-DUP-001", "nasi_bekepor", "ipfs://cid1");
    await expect(
      contract.mintWork(buyer.address, creator.address, "WORK-DUP-001", "nasi_bekepor", "ipfs://cid2")
    )
      .to.be.revertedWithCustomError(contract, "WorkIdAlreadyPublished")
      .withArgs("WORK-DUP-001");
  });

  it("6. Penolakan mint ke address(0) atau creator address(0)", async function () {
    await expect(
      contract.mintWork(ethers.ZeroAddress, creator.address, "WORK-Z1", "gence_ruan", "ipfs://cid")
    ).to.be.revertedWithCustomError(contract, "ZeroAddressNotAllowed");

    await expect(
      contract.mintWork(buyer.address, ethers.ZeroAddress, "WORK-Z2", "gence_ruan", "ipfs://cid")
    ).to.be.revertedWithCustomError(contract, "ZeroAddressNotAllowed");
  });

  it("7. Penolakan parameter string kosong (workId, dishCategory, uri)", async function () {
    await expect(
      contract.mintWork(buyer.address, creator.address, "", "ayam_cincane", "ipfs://cid")
    ).to.be.revertedWithCustomError(contract, "EmptyParameterNotAllowed");

    await expect(
      contract.mintWork(buyer.address, creator.address, "WORK-E2", "", "ipfs://cid")
    ).to.be.revertedWithCustomError(contract, "EmptyParameterNotAllowed");

    await expect(
      contract.mintWork(buyer.address, creator.address, "WORK-E3", "ayam_cincane", "")
    ).to.be.revertedWithCustomError(contract, "EmptyParameterNotAllowed");
  });

  it("8. Pembacaan status isWorkPublished dan penolakan getWorkByTokenId untuk token tidak ada", async function () {
    expect(await contract.isWorkPublished("WORK-CHK-001")).to.equal(false);
    await contract.mintWork(buyer.address, creator.address, "WORK-CHK-001", "gence_ruan", "ipfs://cid");
    expect(await contract.isWorkPublished("WORK-CHK-001")).to.equal(true);
    await expect(contract.getWorkByTokenId(99)).to.be.revertedWithCustomError(contract, "TokenDoesNotExist");
  });

  it("9. Transfer token sah oleh pemilik token & perubahan ownerOf", async function () {
    await contract.mintWork(buyer.address, creator.address, "WORK-TR-001", "nasi_bekepor", "ipfs://cid");
    await contract.connect(buyer).transferFrom(buyer.address, curator2.address, 1);
    expect(await contract.ownerOf(1)).to.equal(curator2.address);
  });

  it("10. Transfer sah oleh operator yang telah di-approve", async function () {
    await contract.mintWork(buyer.address, creator.address, "WORK-APP-001", "ayam_cincane", "ipfs://cid");
    await contract.connect(buyer).approve(curator2.address, 1);
    await contract.connect(curator2).transferFrom(buyer.address, creator.address, 1);
    expect(await contract.ownerOf(1)).to.equal(creator.address);
  });

  it("11. Penolakan transfer oleh pihak yang tidak berhak (revert ERC721InsufficientApproval)", async function () {
    await contract.mintWork(buyer.address, creator.address, "WORK-UNAUTH-001", "gence_ruan", "ipfs://cid");
    await expect(
      contract.connect(unauthorized).transferFrom(buyer.address, unauthorized.address, 1)
    ).to.be.revertedWithCustomError(contract, "ERC721InsufficientApproval");
  });

  it("12. Penolakan transfer ke address(0)", async function () {
    await contract.mintWork(buyer.address, creator.address, "WORK-ZTR-001", "nasi_bekepor", "ipfs://cid");
    await expect(
      contract.connect(buyer).transferFrom(buyer.address, ethers.ZeroAddress, 1)
    ).to.be.revertedWithCustomError(contract, "ERC721InvalidReceiver");
  });

  it("13. Jaminan state tetap utuh saat transaksi minting gagal (revert)", async function () {
    await contract.mintWork(buyer.address, creator.address, "WORK-STATE-001", "ayam_cincane", "ipfs://cid");
    await expect(
      contract.mintWork(buyer.address, creator.address, "WORK-STATE-001", "ayam_cincane", "ipfs://cid2")
    ).to.be.reverted;
    expect(await contract.totalMinted()).to.equal(1n);
    expect(await contract.ownerOf(1)).to.equal(buyer.address);
  });

  it("14. Manajemen pemberian (grantCurator) dan pencabutan (revokeCurator) peran kurator", async function () {
    await contract.grantCurator(curator2.address);
    expect(await contract.hasRole(CURATOR_ROLE, curator2.address)).to.equal(true);
    await contract.connect(curator2).mintWork(buyer.address, creator.address, "WORK-C2-001", "gence_ruan", "ipfs://cid");
    expect(await contract.totalMinted()).to.equal(1n);

    await contract.revokeCurator(curator2.address);
    expect(await contract.hasRole(CURATOR_ROLE, curator2.address)).to.equal(false);
    await expect(
      contract.connect(curator2).mintWork(buyer.address, creator.address, "WORK-C2-002", "gence_ruan", "ipfs://cid2")
    ).to.be.revertedWithCustomError(contract, "AccessControlUnauthorizedAccount");
  });
});
