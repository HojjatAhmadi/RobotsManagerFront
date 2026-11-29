import { useCallback, useEffect, useState } from 'react';
import { Download, HelpCircle, Play } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import type {
  RobotApiItem,
  RobotExecution,
  RobotExecutionSubmission,
} from '../api/robot-types';
import GlassRobotButton from '../components/glass-robot';
import Modal from '../components/modal';
import RobotExecutionForm from '../components/robot-execution-form';
import { toastComp } from '../components/toast/toast-comp.js';
import { useAuth } from '../contexts/AuthContext';
import '../css/robots.css';

const statusLabels: Record<string, string> = {
  pending: 'در انتظار',
  captcha: 'نیازمند کپچا',
  queued: 'در صف',
  running: 'در حال اجرا',
  finished: 'تکمیل‌شده',
  failed: 'ناموفق',
  cancelled: 'لغو‌شده',
};

function formatTimestamp(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString('fa-IR');
}

export default function Robots() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [activeRobot, setActiveRobot] = useState<number | null>(null);
  const [selectedRobot, setSelectedRobot] = useState<RobotApiItem | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [robots, setRobots] = useState<RobotApiItem[]>([]);
  const [robotsLoading, setRobotsLoading] = useState(true);
  const [robotsError, setRobotsError] = useState<string | null>(null);
  const [executions, setExecutions] = useState<RobotExecution[]>([]);
  const [executionsLoading, setExecutionsLoading] = useState(true);
  const [executionsError, setExecutionsError] = useState<string | null>(null);

  const fetchRobots = useCallback(async () => {
    setRobotsLoading(true);
    setRobotsError(null);
    try {
      setRobots(await apiClient.getRobots());
    } catch (error) {
      setRobotsError(error instanceof Error ? error.message : 'دریافت ربات‌ها ناموفق بود.');
    } finally {
      setRobotsLoading(false);
    }
  }, []);

  const fetchExecutions = useCallback(async () => {
    setExecutionsLoading(true);
    setExecutionsError(null);
    try {
      setExecutions(await apiClient.getExecutions());
    } catch (error) {
      setExecutionsError(error instanceof Error ? error.message : 'دریافت تاریخچه ناموفق بود.');
    } finally {
      setExecutionsLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchRobots();
    void fetchExecutions();
  }, [fetchExecutions, fetchRobots]);

  const handleLogout = useCallback(async () => {
    await logout();
    navigate('/', { replace: true });
  }, [logout, navigate]);

  const handleSubmit = useCallback(async (submission: RobotExecutionSubmission) => {
    if (!selectedRobot) return;
    setIsSubmitting(true);
    try {
      await apiClient.startRobotExecution(selectedRobot.rid, submission);
      toastComp.success('درخواست اجرای ربات در صف قرار گرفت؛ اجرای آن هنوز تکمیل نشده است.');
      setSelectedRobot(null);
      await fetchExecutions();
    } catch (error) {
      toastComp.error(error instanceof Error ? error.message : 'شروع اجرای ربات ناموفق بود.');
    } finally {
      setIsSubmitting(false);
    }
  }, [fetchExecutions, selectedRobot]);

  const logoutButton = (
    <div className="w-full flex justify-end px-4" dir="rtl">
      <button
        type="button"
        onClick={() => void handleLogout()}
        className="p-2 bg-green-500/30 hover:bg-green-500/50 rounded-lg text-white transition"
      >
        خروج
      </button>
    </div>
  );

  const robotName = (execution: RobotExecution) =>
    robots.find((robot) => robot.rid === execution.robot)?.name ?? `ربات #${execution.robot}`;

  return (
    <div className="w-full min-h-screen flex flex-col items-center gap-8 py-10 relative bg-primary" dir="rtl">
      {logoutButton}

      <section className="w-full max-w-5xl px-4">
        <h1 className="mb-4 text-2xl font-bold text-white">ربات‌های دانشگاه</h1>
        {robotsLoading ? (
          <div className="w-full py-8 flex justify-center" role="status">
            <div className="w-16 h-16 border-4 border-white/20 rounded-full border-t-8 border-green-500 animate-spin" />
          </div>
        ) : robotsError ? (
          <div className="rounded-xl bg-white/10 p-5 text-center text-red-200">
            <p>{robotsError}</p>
            <button type="button" onClick={() => void fetchRobots()} className="mt-3 rounded-lg bg-green-500/30 px-4 py-2">
              تلاش مجدد
            </button>
          </div>
        ) : robots.length === 0 ? (
          <div className="rounded-xl bg-white/10 p-5 text-center text-white">رباتی برای نمایش وجود ندارد.</div>
        ) : (
          <>
            <div className="flex flex-wrap justify-center gap-4">
              {robots.map((robot) => (
                <GlassRobotButton
                  key={robot.rid}
                  robot={{
                    id: robot.rid,
                    name: robot.name,
                    icon: <Download size={34} />,
                    description: robot.description,
                    locked: robot.can_use !== 1,
                  }}
                  active={activeRobot === robot.rid}
                  onClick={() => {
                    setActiveRobot(robot.rid);
                    setSelectedRobot(robot);
                  }}
                  description={robot.description}
                  locked={robot.can_use !== 1}
                />
              ))}
            </div>

            <div className="table-center mt-6 rounded-xl border border-white/20 bg-white/10 p-4 backdrop-blur-xl">
              <table className="w-full text-lg text-white">
                <thead>
                  <tr className="border-b border-white/30">
                    <th className="py-2 text-center">شماره</th>
                    <th className="text-center">نام</th>
                    <th className="text-center">اجرا</th>
                  </tr>
                </thead>
                <tbody>
                  {robots.map((robot) => (
                    <tr key={robot.rid} className="border-b border-white/10 hover:bg-white/5">
                      <td className="py-2 text-center">{robot.rid}</td>
                      <td className="text-center">{robot.name}</td>
                      <td className="text-center">
                        <button
                          type="button"
                          disabled={robot.can_use !== 1}
                          onClick={() => {
                            setActiveRobot(robot.rid);
                            setSelectedRobot(robot);
                          }}
                          className="rounded-lg bg-green-500/30 p-2 transition hover:bg-green-500/50 disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label={`اجرای ${robot.name}`}
                        >
                          <Play size={20} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <section className="w-full max-w-5xl px-4">
        <h2 className="mb-4 text-xl font-bold text-white">تاریخچه اجراها</h2>
        {executionsLoading ? (
          <div className="rounded-xl bg-white/10 p-5 text-center text-white">در حال دریافت تاریخچه...</div>
        ) : executionsError ? (
          <div className="rounded-xl bg-white/10 p-5 text-center text-red-200">
            <p>{executionsError}</p>
            <button type="button" onClick={() => void fetchExecutions()} className="mt-3 rounded-lg bg-green-500/30 px-4 py-2">
              تلاش مجدد
            </button>
          </div>
        ) : executions.length === 0 ? (
          <div className="rounded-xl bg-white/10 p-5 text-center text-white">تاریخچه اجرا وجود ندارد.</div>
        ) : (
          <div className="flex flex-col gap-3">
            {executions.map((execution) => {
              const queuedAt = formatTimestamp(execution.queued_at);
              return (
                <article key={execution.id} className="rounded-xl border border-white/20 bg-white/10 p-4 text-white">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong>{robotName(execution)}</strong>
                    <span>شناسه اجرا: {execution.id}</span>
                  </div>
                  <p className="mt-2">وضعیت: {statusLabels[execution.status] ?? execution.status}</p>
                  {queuedAt && <p className="mt-1 text-sm text-white/80">زمان صف: {queuedAt}</p>}
                  {execution.console_log && (
                    <pre className="mt-3 max-h-40 overflow-auto rounded-lg bg-black/20 p-3 text-left text-sm" dir="ltr">
                      {execution.console_log}
                    </pre>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <Modal
        isOpen={selectedRobot !== null}
        onClose={() => {
          if (!isSubmitting) setSelectedRobot(null);
        }}
        header={selectedRobot ? `اجرای ربات ${selectedRobot.name}` : 'اجرای ربات'}
        content={selectedRobot ? (
          <div>
            <p className="mb-4 text-center text-gray-600">{selectedRobot.description}</p>
            <RobotExecutionForm
              key={selectedRobot.rid}
              fields={selectedRobot.forms}
              isSubmitting={isSubmitting}
              onSubmit={handleSubmit}
            />
          </div>
        ) : <HelpCircle />}
      />
    </div>
  );
}
