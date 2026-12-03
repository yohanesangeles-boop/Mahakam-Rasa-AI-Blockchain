const fs = require("fs");
const path = require("path");
const { ethers, network, artifacts } = require("hardhat");

async function main() {
  const [deployer, creator, collector] = await ethers.getSigners();
  const net = await ethers.provider.getNetwork();

  console.log("=== DEPLOYMENT GALERIKULINERNFT ===");
  console.log("Network  :", network.name, "| chainId:", net.chainId.toString());
  console.log("Deployer :", deployer.address);

  const Factory = await ethers.getContractFactory("GaleriKulinerNFT");
  const contract = await Factory.deploy(deployer.address);
  const deployReceipt = await contract.deploymentTransaction().wait();
  const contractAddress = await contract.getAddress();
  console.log("Contract :", contractAddress, "| deployGas:", deployReceipt.gasUsed.toString());

  // Sampel Minting
  const mintTx = await contract.mintWork(
    collector ? collector.address : deployer.address,
    creator ? creator.address : deployer.address,
    "SAMPLE-NASI-BEKEPOR-001",
    "nasi_bekepor",
    "ipfs://bafybeigsamplemetadata001"
  );
  const mintReceipt = await mintTx.wait();
  console.log("Mint Gas :", mintReceipt.gasUsed.toString());

  // Sampel Transfer
  let transferGas = "0";
  if (collector && creator) {
    const trTx = await contract
      .connect(collector)
      .transferFrom(collector.address, creator.address, 1);
    const trReceipt = await trTx.wait();
    transferGas = trReceipt.gasUsed.toString();
    console.log("Transfer Gas:", transferGas);
  }

  // Simpan gas_report.json dan GaleriKulinerNFT_ABI.json ke 05_Test_dan_Deployment/Blockchain/
  const outDir = path.resolve(__dirname, "../../../05_Test_dan_Deployment/Blockchain");
  fs.mkdirSync(outDir, { recursive: true });

  const gasReport = {
    network: network.name,
    chainId: Number(net.chainId),
    contractAddress,
    deployer: deployer.address,
    gasUsed: {
      deploy: deployReceipt.gasUsed.toString(),
      mintSample: mintReceipt.gasUsed.toString(),
      transferSample: transferGas,
    },
    timestamp: new Date().toISOString(),
  };
  fs.writeFileSync(path.join(outDir, "gas_report.json"), JSON.stringify(gasReport, null, 2));

  const artifact = await artifacts.readArtifact("GaleriKulinerNFT");
  fs.writeFileSync(
    path.join(outDir, "GaleriKulinerNFT_ABI.json"),
    JSON.stringify(artifact.abi, null, 2)
  );
  console.log("Artefak gas_report.json & ABI disimpan ke:", outDir);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
