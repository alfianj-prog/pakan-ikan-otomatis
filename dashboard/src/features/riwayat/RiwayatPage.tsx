import { motion } from 'framer-motion'
import { useLog } from '../../hooks/useLog'
import { formatLogTime } from '../../lib/format'

export default function RiwayatPage() {
  const logs = useLog()

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' as const }}
      className="max-w-[1280px] mx-auto"
    >
      <article className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container">
                <th className="py-gutter-md px-gutter-lg font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Waktu
                </th>
                <th className="py-gutter-md px-gutter-lg font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Aktivitas
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant dark:divide-dark-outline-variant">
              {logs.length === 0 && (
                <tr>
                  <td colSpan={2} className="py-gutter-xl px-gutter-lg text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Belum ada riwayat
                  </td>
                </tr>
              )}
              {logs.map((log, i) => (
                <motion.tr
                  key={i}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03, duration: 0.3 }}
                  className="hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors duration-state-change"
                >
                  <td className="py-gutter-md px-gutter-lg font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                    {formatLogTime(log.e)}
                  </td>
                  <td className="py-gutter-md px-gutter-lg font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                    {log.m}
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
    </motion.div>
  )
}
