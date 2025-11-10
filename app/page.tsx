'use client'
import { useEffect, useState } from 'react'
import {
  connectWallet,
  getAccountAndNetwork,
  readContractBalance,
  readOwner,
  readAllDonations,
  sendDonation,
  withdrawDonations,
} from '@/lib/eth'

export default function DonationWall() {
  const [account, setAccount] = useState<string | undefined>()
  const [chainName, setChainName] = useState<string | undefined>()
  const [balanceEth, setBalanceEth] = useState<string>('0')
  const [owner, setOwner] = useState<string | undefined>()
  const [donations, setDonations] = useState<any[]>([])
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [amount, setAmount] = useState('0.01')
  const [loading, setLoading] = useState(false)
  const [alert, setAlert] = useState('')

  useEffect(() => {
    refreshAll()
  }, [])

  async function refreshAll() {
    try {
      const info = await getAccountAndNetwork()
      setAccount(info.account)
      setChainName(info.chainName)
      const [bal, own, list] = await Promise.all([
        readContractBalance(),
        readOwner(),
        readAllDonations(),
      ])
      setBalanceEth(bal)
      setOwner(own)
      setDonations(list.reverse())
    } catch (err) {
      console.error(err)
    }
  }

  const isOwner =
    owner && account && owner.toLowerCase() === account.toLowerCase()

  async function handleConnect() {
    setLoading(true)
    setAlert('')
    try {
      const addr = await connectWallet()
      setAccount(addr)
      await refreshAll()
      setAlert('✅ 지갑 연결 완료!')
    } catch (e) {
      setAlert('❌ 지갑 연결 실패')
    } finally {
      setLoading(false)
    }
  }

  async function handleDonate() {
    setLoading(true)
    setAlert('')
    try {
      const hash = await sendDonation(name, message, amount)
      await refreshAll()
      setName('')
      setMessage('')
      setAmount('0.01')
      setAlert(`💝 후원 완료! 트랜잭션: ${hash}`)
    } catch (e) {
      setAlert('❌ 후원 실패')
    } finally {
      setLoading(false)
    }
  }

  async function handleWithdraw() {
    setLoading(true)
    setAlert('')
    try {
      const hash = await withdrawDonations()
      await refreshAll()
      setAlert(`💸 인출 성공! 트랜잭션: ${hash}`)
    } catch {
      setAlert('❌ 인출 실패')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-linear-to-br from-pink-50 to-blue-50 p-8 sm:p-16">
      <div className="max-w-5xl mx-auto">
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-10">
          <div>
            <h1 className="text-4xl font-extrabold text-gray-800 mb-2">
              🌸 Donation Wall
            </h1>
            <p className="text-sm text-gray-600">
              당신의 메시지가 블록체인에 남습니다.
            </p>
          </div>
          <button
            onClick={handleConnect}
            disabled={loading}
            className="mt-4 sm:mt-0 px-5 py-2 bg-gray-900 text-white rounded-md hover:opacity-90 disabled:opacity-50 transition"
          >
            {account ? '지갑 새로고침' : '지갑 연결'}
          </button>
        </header>

        {/* 요약 박스 */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="p-4 bg-white rounded-2xl shadow-sm border">
            <div className="text-sm text-gray-500">네트워크</div>
            <div className="font-semibold text-lg">{chainName ?? '-'}</div>
          </div>
          <div className="p-4 bg-white rounded-2xl shadow-sm border">
            <div className="text-sm text-gray-500">컨트랙트 잔액 (ETH)</div>
            <div className="font-semibold text-lg">{balanceEth}</div>
          </div>
          <div className="p-4 bg-white rounded-2xl shadow-sm border">
            <div className="text-sm text-gray-500">오너</div>
            <div className="text-xs break-all font-mono">{owner ?? '-'}</div>
          </div>
        </section>

        {/* 후원 입력 폼 */}
        <section className="bg-white p-6 rounded-2xl shadow-md border mb-10">
          <h2 className="text-xl font-bold mb-4 text-gray-800">💌 후원하기</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="이름"
              className="border rounded-md px-3 py-2"
            />
            <input
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="금액 (ETH)"
              className="border rounded-md px-3 py-2"
            />
            <button
              onClick={handleDonate}
              disabled={loading}
              className="bg-pink-500 text-white rounded-md px-4 py-2 font-semibold hover:opacity-90 disabled:opacity-50"
            >
              후원 전송
            </button>
          </div>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="메시지를 입력하세요"
            className="w-full border rounded-md px-3 py-2 h-20"
          />
        </section>

        {/* 인출 버튼 */}
        {isOwner && (
          <section className="mb-10 text-center">
            <button
              onClick={handleWithdraw}
              disabled={loading}
              className="px-6 py-2 bg-emerald-600 text-white font-semibold rounded-md hover:opacity-90 disabled:opacity-50"
            >
              💸 오너 잔액 인출
            </button>
          </section>
        )}

        {/* 후원 WALL (카드 그리드) */}
        <section>
          <h2 className="text-2xl font-bold mb-6 text-gray-800">
            🎁 최근 후원 메시지
          </h2>
          {donations.length === 0 ? (
            <p className="text-gray-500 text-sm">아직 후원이 없습니다.</p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {donations.map((d, i) => (
                <div
                  key={i}
                  className="bg-white p-4 rounded-2xl border shadow-sm hover:shadow-md transition"
                >
                  <div className="font-semibold text-gray-800">
                    {d.name || '익명'}
                  </div>
                  <p className="text-gray-600 text-sm mt-1 mb-3 wrap-break-word">
                    {d.message}
                  </p>
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>💰 {d.amount} ETH</span>
                    <span>
                      {new Date(d.timestamp * 1000).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 알림 */}
        {alert && (
          <div className="mt-6 p-3 border rounded-md bg-gray-100 text-sm text-gray-700 break-all">
            {alert}
          </div>
        )}

        {/* 푸터 */}
        <footer className="mt-12 text-center text-gray-400 text-sm">
          Donation Wall © 2025 | 학번: 92212984 | 이름: 이시훈
        </footer>
      </div>
    </main>
  )
}
