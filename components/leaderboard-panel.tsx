'use client';

import { useMemo, useState } from 'react';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';
import { formatMoney } from '@/lib/utils';

type LeaderboardRow = {
  rank: number;
  userId: number;
  name: string;
  total: number;
};

type CategoryTotal = {
  categoryId: number;
  categoryName: string;
  total: number;
};

const COLORS = ['#0f766e', '#0369a1', '#b45309', '#be123c', '#4f46e5', '#15803d', '#a16207'];

export function LeaderboardPanel({
  rows,
  overallCategories,
  initialUserId,
  initialUserCategories
}: {
  rows: LeaderboardRow[];
  overallCategories: CategoryTotal[];
  initialUserId: number;
  initialUserCategories: CategoryTotal[];
}) {
  const [selectedUserId, setSelectedUserId] = useState(initialUserId);
  const [userCategories, setUserCategories] = useState(initialUserCategories);
  const [loading, setLoading] = useState(false);

  const selectedUser = useMemo(
    () => rows.find((row) => row.userId === selectedUserId) ?? rows[0],
    [rows, selectedUserId]
  );

  const pieData = userCategories
    .filter((item) => item.total > 0)
    .map((item) => ({
      name: item.categoryName,
      value: item.total
    }));

  const personTotal = pieData.reduce((sum, item) => sum + item.value, 0);

  async function selectUser(userId: number) {
    if (userId === selectedUserId) {
      return;
    }
    setSelectedUserId(userId);
    setLoading(true);
    try {
      const response = await fetch(`/api/leaderboard/categories?userId=${userId}`);
      if (response.ok) {
        const data = (await response.json()) as CategoryTotal[];
        setUserCategories(data);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white/90 shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-lg font-semibold text-slate-900">Leaderboard</h2>
          <p className="text-sm text-slate-500">Ranked by total earnings across all categories</p>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-5 py-3 font-medium">Rank</th>
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Total Earnings</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const active = row.userId === selectedUserId;
                return (
                  <tr
                    key={row.userId}
                    onClick={() => selectUser(row.userId)}
                    className={`cursor-pointer border-t border-slate-100 transition-colors ${
                      active ? 'bg-teal-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="px-5 py-3 font-semibold text-slate-900">#{row.rank}</td>
                    <td className="px-5 py-3 text-slate-800">{row.name}</td>
                    <td className="px-5 py-3 font-medium text-teal-800">{formatMoney(row.total)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900">Overall Category Earnings</h3>
          <p className="mb-4 text-sm text-slate-500">Sum of every user record by category</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={overallCategories}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="categoryName" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip formatter={(value) => formatMoney(Number(value ?? 0))} />
                <Bar dataKey="total" fill="#0f766e" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900">
            {selectedUser ? `${selectedUser.name}'s Category Mix` : 'Category Mix'}
          </h3>
          <p className="mb-4 text-sm text-slate-500">
            {loading
              ? 'Loading...'
              : `Pie share of each category · Total ${formatMoney(personTotal)}`}
          </p>
          <div className="h-72">
            {pieData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                No earning records for this user
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={90}
                    label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                  >
                    {pieData.map((_, index) => (
                      <Cell key={index} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatMoney(Number(value ?? 0))} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
