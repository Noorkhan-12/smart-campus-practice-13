import { useEffect, useMemo, useState } from 'react';
import { Clock, DoorClosed, CheckCircle2, XCircle, CalendarClock, Building2, Users, Ban, SlidersHorizontal, SearchX, Sparkles, AlertCircle } from 'lucide-react';
import { sampleRooms, sampleBookings } from '@/lib/sampleData';
import { checkAvailability, minutesToLabel, labelToMinutes, MAX_BOOKING_MINUTES } from '@/lib/availability';
import { filterRooms, collectEquipment } from '@/lib/filterRooms';
import { validateExplainInput, createMockLLMAdapter, generateExplanationSafe, type ExplanationResult } from '@/lib/explainAvailability';
import type { AvailabilityResult, Room } from '@/lib/types';

const TIME_OPTIONS: number[] = Array.from({ length: 49 }, (_, i) => i * 30);
const CAPACITY_OPTIONS: number[] = [0, 10, 15, 20, 25, 30, 40, 50, 60];

export default function App() {
  const [rooms] = useState<Room[]>(sampleRooms);
  const [bookings] = useState(sampleBookings);
  const [selectedRoomId, setSelectedRoomId] = useState<string>('');
  const [startLabel, setStartLabel] = useState<string>('');
  const [endLabel, setEndLabel] = useState<string>('');
  const [currentTime, setCurrentTime] = useState<number>(600);
  const [result, setResult] = useState<AvailabilityResult | null>(null);
  const [minCapacity, setMinCapacity] = useState<number>(0);
  const [requiredEquipment, setRequiredEquipment] = useState<string[]>([]);
  const [explanation, setExplanation] = useState<ExplanationResult | null>(null);
  const [explainError, setExplainError] = useState<string | null>(null);
  const [explainLoading, setExplainLoading] = useState(false);

  const equipmentOptions = useMemo(() => collectEquipment(rooms), [rooms]);

  const filteredRooms = useMemo(
    () => filterRooms(rooms, { minCapacity, requiredEquipment }),
    [rooms, minCapacity, requiredEquipment],
  );

  const selectedRoom = useMemo(
    () => filteredRooms.find((r) => r.id === selectedRoomId) ?? null,
    [filteredRooms, selectedRoomId],
  );

  const roomBookings = useMemo(
    () => (selectedRoom ? bookings.filter((b) => b.roomId === selectedRoom.id) : []),
    [bookings, selectedRoom],
  );

  // If filters hide the currently selected room, clear the selection and result.
  useEffect(() => {
    if (selectedRoomId && !selectedRoom) {
      setSelectedRoomId('');
      setResult(null);
    }
  }, [selectedRoomId, selectedRoom]);

  function handleSelectRoom(id: string) {
    if (id === selectedRoomId) return;
    setSelectedRoomId(id);
    setResult(null);
  }

  function toggleEquipment(item: string) {
    setRequiredEquipment((prev) =>
      prev.includes(item) ? prev.filter((e) => e !== item) : [...prev, item],
    );
  }

  function handleCheck() {
    if (!selectedRoom) {
      setResult({ status: 'unavailable', reasonKeys: ['invalid_time'], reasons: ['Please select a room first.'] });
      return;
    }
    const start = labelToMinutes(startLabel);
    const end = labelToMinutes(endLabel);
    setResult(checkAvailability(selectedRoom, start, end, currentTime, bookings));
  }

  function handleReset() {
    setSelectedRoomId('');
    setStartLabel('');
    setEndLabel('');
    setResult(null);
    setMinCapacity(0);
    setRequiredEquipment([]);
    setExplanation(null);
    setExplainError(null);
  }

  async function handleExplain() {
    if (!result || !selectedRoom) {
      setExplainError('Please check availability first.');
      return;
    }
    const validation = validateExplainInput(
      selectedRoom.name,
      startLabel,
      endLabel,
      result,
    );
    if (!validation.valid) {
      setExplainError(validation.error);
      setExplanation(null);
      return;
    }
    setExplainLoading(true);
    setExplainError(null);
    try {
      const adapter = createMockLLMAdapter({ delayMs: 300 });
      const expl = await generateExplanationSafe(validation.data, adapter);
      setExplanation(expl);
    } catch {
      setExplainError('Could not generate an explanation. Please try again.');
    } finally {
      setExplainLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <div className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
        <header className="mb-8 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-600 text-white shadow-sm">
            <CalendarClock className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Smart Campus Room Availability
            </h1>
            <p className="text-sm text-slate-500">Check if a campus room is free for your desired time slot.</p>
          </div>
        </header>

        <div className="space-y-6">
          {/* Current time control */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-700">
              <Clock className="h-4 w-4 text-sky-600" />
              Current time (simulated)
            </label>
            <select
              value={currentTime}
              onChange={(e) => setCurrentTime(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-sky-500 focus:ring-2 focus:ring-sky-200 focus:outline-none"
            >
              {TIME_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {minutesToLabel(t)} {t < currentTime ? '' : ''}
                </option>
              ))}
            </select>
            <p className="mt-1.5 text-xs text-slate-400">
              Bookings must start after this time. Used to simulate "now" for the checker.
            </p>
          </section>

          {/* Room selection */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <label className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
              <DoorClosed className="h-4 w-4 text-sky-600" />
              Select a room
            </label>

            {/* Filters */}
            <div className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Minimum capacity</label>
                  <select
                    value={minCapacity}
                    onChange={(e) => setMinCapacity(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-sky-500 focus:ring-2 focus:ring-sky-200 focus:outline-none"
                  >
                    {CAPACITY_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c === 0 ? 'Any' : `≥ ${c}`}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <span className="mb-1 block text-xs font-medium text-slate-600">Required equipment</span>
                  <div className="flex flex-wrap gap-2">
                    {equipmentOptions.map((item) => {
                      const active = requiredEquipment.includes(item);
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => toggleEquipment(item)}
                          className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                            active
                              ? 'border-sky-500 bg-sky-50 text-sky-700'
                              : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400'
                          }`}
                        >
                          {item}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {filteredRooms.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 py-10 text-center">
                <SearchX className="h-8 w-8 text-slate-400" />
                <p className="text-sm font-medium text-slate-600">No rooms match your filters</p>
                <p className="text-xs text-slate-400">Try lowering the capacity or removing equipment requirements.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {filteredRooms.map((room) => {
                  const isSelected = selectedRoomId === room.id;
                  return (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => handleSelectRoom(room.id)}
                      className={`flex flex-col gap-1 rounded-xl border p-4 text-left transition-all ${
                        isSelected
                          ? 'border-sky-500 bg-sky-50 ring-2 ring-sky-200'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-900">{room.name}</span>
                        {room.blocked ? (
                          <span className="flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
                            <Ban className="h-3 w-3" /> Blocked
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" /> Active
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 text-xs text-slate-500">
                        <Building2 className="h-3 w-3" /> {room.building}
                      </div>
                      <div className="flex items-center gap-1 text-xs text-slate-500">
                        <Users className="h-3 w-3" /> Capacity: {room.capacity}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {room.equipment.map((item) => (
                          <span key={item} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                            {item}
                          </span>
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Time selection */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700">
              <Clock className="h-4 w-4 text-sky-600" />
              Booking interval
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">Start time</label>
                <select
                  value={startLabel}
                  onChange={(e) => setStartLabel(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-sky-500 focus:ring-2 focus:ring-sky-200 focus:outline-none"
                >
                  <option value="">--:--</option>
                  {TIME_OPTIONS.map((t) => (
                    <option key={t} value={`${minutesToLabel(t)}`}>
                      {minutesToLabel(t)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-600">End time</label>
                <select
                  value={endLabel}
                  onChange={(e) => setEndLabel(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-sky-500 focus:ring-2 focus:ring-sky-200 focus:outline-none"
                >
                  <option value="">--:--</option>
                  {TIME_OPTIONS.map((t) => (
                    <option key={t} value={`${minutesToLabel(t)}`}>
                      {minutesToLabel(t)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              Max {MAX_BOOKING_MINUTES} minutes. End time must be after start. Touching endpoints (e.g. 10:00–10:30 and 10:30–11:00) are allowed.
            </p>

            <div className="mt-4 flex gap-3">
              <button
                type="button"
                onClick={handleCheck}
                disabled={!selectedRoomId || !startLabel || !endLabel}
                className="flex-1 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                Check Availability
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100"
              >
                Reset
              </button>
            </div>
          </section>

          {/* Explain button */}
          {result && (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleExplain}
                disabled={explainLoading}
                className="flex items-center gap-2 rounded-lg border border-sky-300 bg-sky-50 px-4 py-2.5 text-sm font-medium text-sky-700 transition-colors hover:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" />
                {explainLoading ? 'Explaining…' : 'Explain availability'}
              </button>
            </div>
          )}

          {/* Explanation error */}
          {explainError && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              {explainError}
            </div>
          )}

          {/* AI Explanation panel — visually distinct from authoritative result */}
          {explanation && (
            <section className="rounded-2xl border border-violet-200 bg-violet-50 p-5 shadow-sm">
              <div className="flex items-start gap-3">
                <Sparkles className="mt-0.5 h-5 w-5 flex-shrink-0 text-violet-600" />
                <div className="flex-1">
                  <h3 className="text-sm font-bold text-violet-800">AI explanation (mock-generated)</h3>
                  <p className="mt-1.5 text-sm text-violet-700">{explanation.explanation}</p>
                  <p className="mt-2 text-xs text-violet-400">
                    This explanation is generated by a mock adapter, not a real AI. The availability status above is the authoritative result.
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* Result */}
          {result && (
            <section
              className={`rounded-2xl border p-5 shadow-sm transition-all ${
                result.status === 'available'
                  ? 'border-emerald-200 bg-emerald-50'
                  : 'border-red-200 bg-red-50'
              }`}
            >
              <div className="flex items-start gap-3">
                {result.status === 'available' ? (
                  <CheckCircle2 className="mt-0.5 h-6 w-6 flex-shrink-0 text-emerald-600" />
                ) : (
                  <XCircle className="mt-0.5 h-6 w-6 flex-shrink-0 text-red-600" />
                )}
                <div className="flex-1">
                  <h3
                    className={`text-base font-bold ${
                      result.status === 'available' ? 'text-emerald-800' : 'text-red-800'
                    }`}
                  >
                    {result.status === 'available'
                      ? 'Available — this room can be booked!'
                      : 'Unavailable — this slot cannot be booked'}
                  </h3>
                  {result.status === 'unavailable' && (
                    <ul className="mt-2 space-y-1">
                      {result.reasons.map((r, i) => (
                        <li key={i} className="text-sm text-red-700">
                          • {r}
                        </li>
                      ))}
                    </ul>
                  )}
                  {result.status === 'available' && (
                    <p className="mt-1 text-sm text-emerald-700">
                      {selectedRoom?.name} is free from {startLabel} to {endLabel}. No conflicts detected.
                    </p>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Existing bookings for selected room */}
          {selectedRoom && roomBookings.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="mb-3 text-sm font-semibold text-slate-700">
                Existing bookings for {selectedRoom.name}
              </h2>
              <ul className="space-y-2">
                {[...roomBookings]
                  .sort((a, b) => a.start - b.start)
                  .map((b) => (
                    <li
                      key={b.id}
                      className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm"
                    >
                      <span className="font-medium text-slate-700">{b.title}</span>
                      <span className="text-slate-500">
                        {minutesToLabel(b.start)} – {minutesToLabel(b.end)}
                      </span>
                    </li>
                  ))}
              </ul>
            </section>
          )}
        </div>

        <footer className="mt-10 text-center text-xs text-slate-400">
          Fictional sample data · No real bookings are created or modified
        </footer>
      </div>
    </div>
  );
}
