import {
  BrowserProvider,
  Contract,
  Eip1193Provider,
  JsonRpcSigner,
  formatEther,
  parseEther,
} from 'ethers'
import abiJson from '@/lib/DonationBoard.json'
import { contractAddress, chainId } from '@/lib/constants'

// If the imported JSON is a full artifact (Hardhat/Truffle), prefer its `abi` field.
const abi = (abiJson as any).abi ?? abiJson

// ✅ 1. 브라우저에 MetaMask(EIP-1193 Provider)가 존재하는지 확인
export function getInjectedProvider(): Eip1193Provider | null {
  if (typeof window === 'undefined') return null
  const anyWindow = window as unknown as { ethereum?: Eip1193Provider }
  return anyWindow.ethereum ?? null
}

// ✅ 2. ethers의 BrowserProvider 인스턴스 생성
export function getBrowserProvider(): BrowserProvider {
  const injected = getInjectedProvider()
  if (!injected) {
    throw new Error('지갑(예: MetaMask)이 설치되어 있지 않습니다.')
  }
  return new BrowserProvider(injected)
}

// ✅ 3. 현재 지갑 연결자의 서명자(signer) 객체 반환
export async function getSigner(): Promise<JsonRpcSigner> {
  const provider = getBrowserProvider()
  return await provider.getSigner()
}

// ✅ 4. 현재 네트워크가 올바른지 확인 (예: Sepolia)
export async function ensureNetwork(): Promise<void> {
  const provider = getBrowserProvider()
  const network = await provider.getNetwork()
  if (Number(network.chainId) !== chainId) {
    throw new Error(`네트워크가 올바르지 않습니다. 필요한 체인 ID: ${chainId}`)
  }
}

// ✅ 5. MetaMask 지갑 연결 및 계정 주소 반환
export async function connectWallet(): Promise<string> {
  const injected = getInjectedProvider()
  if (!injected || !('request' in injected)) {
    throw new Error('EIP-1193 provider를 찾을 수 없습니다.')
  }
  const accounts = (await injected.request({
    method: 'eth_requestAccounts',
  })) as string[]
  if (!accounts || accounts.length === 0) {
    throw new Error('지갑 계정을 가져올 수 없습니다.')
  }
  return accounts[0]
}

// ✅ 6. Contract 인스턴스 생성 (provider 또는 signer로)
export async function getContract(withSigner = false): Promise<Contract> {
  const provider = getBrowserProvider()
  if (withSigner) {
    const signer = await getSigner()
    return new Contract(contractAddress, abi, signer)
  }
  return new Contract(contractAddress, abi, provider)
}

// ✅ 7. 컨트랙트 소유자 주소 조회
export async function readOwner(): Promise<string> {
  const contract = await getContract(false)
  return (await contract.owner()) as string
}

// ✅ 8. 컨트랙트 전체 잔액(ETH) 조회
export async function readContractBalance(): Promise<string> {
  const contract = await getContract(false)
  const raw = (await contract.getBalance()) as bigint
  return formatEther(raw)
}

// ✅ 9. 전체 후원 내역 불러오기 (Donation 구조체 배열)
export async function readAllDonations(): Promise<
  {
    donor: string
    name: string
    message: string
    amount: string
    timestamp: number
  }[]
> {
  const contract = await getContract(false)
  const rawDonations = await contract.getAllDonations()

  return rawDonations.map((d: any) => ({
    donor: d.donor,
    name: d.name,
    message: d.message,
    amount: formatEther(d.amount),
    timestamp: Number(d.timestamp),
  }))
}

// ✅ 10. 후원 전송 (ETH + 이름 + 메시지 함께 전송)
export async function sendDonation(
  name: string,
  message: string,
  amountEth: string
): Promise<string> {
  await ensureNetwork()
  const contract = await getContract(true)
  const tx = await contract.donate(name, message, {
    value: parseEther(amountEth),
  })
  const receipt = await tx.wait()
  return receipt?.hash ?? tx.hash
}

// ✅ 11. 오너가 모든 후원금 인출
export async function withdrawDonations(): Promise<string> {
  await ensureNetwork()
  const contract = await getContract(true)
  const tx = await contract.withdraw()
  const receipt = await tx.wait()
  return receipt?.hash ?? tx.hash
}

// ✅ 12. 현재 계정 + 네트워크 정보
export async function getAccountAndNetwork(): Promise<{
  account?: string
  chainId?: number
  chainName?: string
}> {
  try {
    const provider = getBrowserProvider()
    const signer = await provider.getSigner()
    const address = await signer.getAddress().catch(() => undefined)
    const net = await provider.getNetwork()
    return {
      account: address,
      chainId: Number(net.chainId),
      chainName: net.name,
    }
  } catch {
    return {}
  }
}
