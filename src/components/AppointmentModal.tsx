import React, { useState } from 'react';
import { Calendar, CheckCircle2, Video, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiFetch } from '../lib/api';

export function AppointmentModal() {
  const { appointment, closeAppointment, user, toast } = useStore();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [inquiryType, setInquiryType] = useState<'video_call' | 'showroom' | 'bridal' | 'custom'>(
    appointment.inquiryType || 'video_call'
  );
  const [preferredDate, setPreferredDate] = useState('2027-01-10');
  const [preferredSlot, setPreferredSlot] = useState('11:30 AM IST');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (!appointment.open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch('/api/inquiries', {
        method: 'POST',
        body: JSON.stringify({
          name,
          phone,
          email,
          inquiryType,
          preferredDate,
          preferredSlot,
          productSlug: appointment.productSlug || '',
          message,
        }),
      });
      setSubmitted(true);
      toast('Draping appointment requested — our curator will confirm shortly.');
    } catch (err: any) {
      toast(err.message || 'Could not submit inquiry', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="overlay-backdrop center"
      onClick={() => {
        setSubmitted(false);
        closeAppointment();
      }}
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Video size={20} style={{ color: 'var(--gold-dark)' }} />
            <h3>Private Draping Appointment</h3>
          </div>
          <button
            className="btn-icon"
            onClick={() => {
              setSubmitted(false);
              closeAppointment();
            }}
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        <div style={{ padding: '24px' }}>
          {submitted ? (
            <div style={{ textAlign: 'center', padding: '24px 0' }}>
              <CheckCircle2 size={46} style={{ color: 'var(--success)', marginBottom: 14 }} />
              <h4 style={{ fontFamily: 'var(--font-display)', fontSize: 30, color: 'var(--maroon)', margin: '0 0 8px' }}>
                We look forward to hosting you
              </h4>
              <p style={{ fontSize: 14, color: 'var(--ink-muted)', lineHeight: 1.6, marginBottom: 22 }}>
                Your {inquiryType.replace('_', ' ')} request for <strong>{preferredDate}</strong> at <strong>{preferredSlot}</strong> has been logged with our saree showroom desk.
              </p>
              <button
                className="btn btn-maroon"
                onClick={() => {
                  setSubmitted(false);
                  closeAppointment();
                }}
              >
                Continue Exploring
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <p style={{ fontSize: 13.5, color: 'var(--ink-muted)', marginTop: 0, lineHeight: 1.6 }}>
                Preview Kanjivaram, Banarasi, Paithani, and Organza drapes over natural daylight video call or reserve a private suite in Mumbai or Jaipur.
              </p>

              <div className="form-grid-2">
                <div className="field">
                  <label>Full Name *</label>
                  <input className="input" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Priya Nair" />
                </div>
                <div className="field">
                  <label>Mobile / WhatsApp *</label>
                  <input className="input" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98200 00000" />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="field">
                  <label>Email</label>
                  <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="priya@example.com" />
                </div>
                <div className="field">
                  <label>Session Type</label>
                  <select className="select" value={inquiryType} onChange={(e) => setInquiryType(e.target.value as any)}>
                    <option value="video_call">Live Video Call Draping</option>
                    <option value="showroom">Flagship Showroom Visit</option>
                    <option value="bridal">Bridal Trousseau Curation</option>
                    <option value="custom">Custom Loom / Colourway Order</option>
                  </select>
                </div>
              </div>

              <div className="form-grid-2">
                <div className="field">
                  <label>Preferred Date</label>
                  <input className="input" type="date" value={preferredDate} onChange={(e) => setPreferredDate(e.target.value)} />
                </div>
                <div className="field">
                  <label>Preferred Slot</label>
                  <select className="select" value={preferredSlot} onChange={(e) => setPreferredSlot(e.target.value)}>
                    <option>11:30 AM IST</option>
                    <option>02:00 PM IST</option>
                    <option>04:30 PM IST</option>
                    <option>07:00 PM IST</option>
                  </select>
                </div>
              </div>

              <div className="field">
                <label>Notes or Sarees to Preview</label>
                <textarea
                  className="textarea"
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share wedding dates, preferred weaves, colourways, or SKU names..."
                />
              </div>

              <button type="submit" className="btn btn-gold" style={{ width: '100%' }} disabled={submitting}>
                <Calendar size={15} /> {submitting ? 'Confirming Request...' : 'Confirm Private Appointment'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
