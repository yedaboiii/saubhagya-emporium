import { useEffect, useState } from 'react';
import { Award, Calendar, MessageCircle, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../lib/api';
import { buildGeneralWhatsAppUrl } from '../lib/contact';
import { formatINR } from '../lib/pricing';

export function GoldSchemePage() {
  const { user, showroomSettings, toast } = useStore();
  const navigate = useNavigate();
  const [monthly, setMonthly] = useState(5000);
  const [schemes, setSchemes] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const loadSchemes = () => {
    if (!user) return;
    apiFetch<{ schemes: any[] }>('/api/gold-schemes')
      .then((r) => setSchemes(r.schemes))
      .catch(() => {});
  };

  useEffect(() => {
    loadSchemes();
  }, [user]);

  const totalPaid = monthly * 11;
  const bonus = monthly;
  const maturityValue = totalPaid + bonus;

  const enroll = async () => {
    if (!user) {
      toast('Please sign in first to register interest in the Trousseau Plan.', 'maroon');
      navigate('/account');
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch('/api/gold-schemes', {
        method: 'POST',
        body: JSON.stringify({ planName: 'Saubhagya Emporium Trousseau 11+1', monthlyAmount: monthly }),
      });
      toast('Registered in Saubhagya Emporium Trousseau 11+1 Plan!');
      loadSchemes();
    } catch (e: any) {
      toast(e.message || 'Enrollment failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container section-pad" style={{ paddingTop: 40, maxWidth: 1020 }}>
      <div className="section-header">
        <span className="eyebrow centered">Bridal Saree Savings Plan</span>
        <h1 className="display-title" style={{ fontSize: 'clamp(36px, 5vw, 56px)' }}>
          Trousseau Plan <em>11+1</em>
        </h1>
        <p>Plan your wedding silk trousseau ahead: pay 11 monthly installments at the showroom and House of Saubhagya Emporium adds the 12th month free toward any handloom saree.</p>
      </div>

      <div className="card-surface" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 32, marginBottom: 32 }}>
        <div>
          <label style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'var(--maroon)' }}>
            Monthly Contribution: {formatINR(monthly)}
          </label>
          <input
            type="range"
            min={2000}
            max={50000}
            step={1000}
            value={monthly}
            onChange={(e) => setMonthly(Number(e.target.value))}
            style={{ width: '100%', accentColor: '#C89D54', margin: '18px 0' }}
          />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {[2000, 5000, 10000, 15000, 25000].map((v) => (
              <button key={v} className={`purity-pill ${monthly === v ? 'active' : ''}`} onClick={() => setMonthly(v)}>
                {formatINR(v)}
              </button>
            ))}
          </div>
        </div>

        <div className="price-breakdown-box tabular" style={{ padding: 20 }}>
          <div className="pb-row"><span>Your 11 Showroom Installments</span><span>{formatINR(totalPaid)}</span></div>
          <div className="pb-row"><span style={{ color: 'var(--success)' }}>Saubhagya Emporium 12th Month Gift Bonus</span><span style={{ color: 'var(--success)' }}>+ {formatINR(bonus)}</span></div>
          <div className="pb-row total"><span>Total Saree Credit Value</span><span>{formatINR(maturityValue)}</span></div>
          <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
            <a
              href={buildGeneralWhatsAppUrl(
                showroomSettings,
                `Namaste, I am interested in the Saubhagya Emporium Trousseau 11+1 Plan (${formatINR(monthly)}/month → ${formatINR(maturityValue)} value). Please share details.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp"
              style={{ flex: 1 }}
            >
              <MessageCircle size={14} /> Ask on WhatsApp
            </a>
            <button className="btn btn-gold" onClick={enroll} disabled={submitting}>
              <Sparkles size={14} /> Register
            </button>
          </div>
        </div>
      </div>

      {schemes.length > 0 && (
        <div>
          <h3 className="display-title" style={{ fontSize: 30, marginBottom: 14 }}>Your Active Plans</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: 16 }}>
            {schemes.map((s) => (
              <div key={s.id} className="card-surface">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <strong style={{ fontFamily: 'var(--font-display)', fontSize: 22, color: 'var(--maroon)' }}>{s.planName}</strong>
                  <span className="status-pill active">{s.status}</span>
                </div>
                <div className="pb-row tabular"><span>Monthly</span><strong>{formatINR(s.monthlyAmount)}</strong></div>
                <div className="pb-row tabular"><span>Progress</span><strong>{s.monthsPaid} / {s.monthsTotal} Months</strong></div>
                <div className="pb-row tabular"><span>Deposited</span><strong>{formatINR(s.totalDeposited)}</strong></div>
                <div className="pb-row tabular"><span><Calendar size={12} /> Maturity</span><span>{s.maturityDate}</span></div>
                <div className="pb-row tabular" style={{ marginTop: 6, color: 'var(--success)' }}>
                  <span><Award size={12} /> Bonus Credit</span><strong>{formatINR(s.bonusAmount)}</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
