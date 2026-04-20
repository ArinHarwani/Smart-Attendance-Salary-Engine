"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Users, Plus, Trash2, X, RefreshCw } from "lucide-react";
import type { Staff, Team } from "@/lib/types";

export default function TeamsManagement() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [newTeamName, setNewTeamName] = useState("");
  const [isAddingTeam, setIsAddingTeam] = useState(false);
  const [addingLoading, setAddingLoading] = useState(false);
  const [error, setError] = useState("");

  const [selectedStaff, setSelectedStaff] = useState<Staff | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [teamsRes, staffRes] = await Promise.all([
        fetch("/api/teams"),
        fetch("/api/staff")
      ]);
      setTeams(await teamsRes.json());
      setStaffList((await staffRes.json()).filter((s: Staff) => s.is_active));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddTeam = async () => {
    if (!newTeamName.trim()) return;
    setAddingLoading(true);
    try {
      const res = await fetch("/api/teams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newTeamName }),
      });
      if (!res.ok) throw new Error("Failed to create team.");
      setNewTeamName("");
      setIsAddingTeam(false);
      fetchData();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setAddingLoading(false);
    }
  };

  const handleDeleteTeam = async (id: string) => {
    if (!confirm("Are you sure? Members will become unassigned.")) return;
    try {
      await fetch(`/api/teams/${id}`, { method: "DELETE" });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleAssignTeam = async (staffId: string, teamId: string | null) => {
    try {
      // Find staff and update
      const staff = staffList.find(s => s.id === staffId);
      if (!staff) return;
      
      const res = await fetch(`/api/staff/${staffId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...staff, team_id: teamId }),
      });
      
      if (!res.ok) throw new Error("Failed to assign team.");
      setSelectedStaff(null);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
      </div>
    );
  }

  const unassignedStaff = staffList.filter(s => !s.team_id);

  return (
    <div className="min-h-screen pb-24 md:pb-8">
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-slate-900/80 border-b border-white/5">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Link href="/admin" className="p-2 bg-white/5 rounded-full hover:bg-white/10 transition">
              <ArrowLeft className="w-4 h-4 text-slate-400" />
            </Link>
            <div className="flex items-center space-x-2">
              <Users className="w-5 h-5 text-blue-400" />
              <h1 className="text-lg font-bold text-white">Team Management</h1>
            </div>
          </div>
          <button 
            onClick={() => setIsAddingTeam(true)}
            className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-xl text-sm font-medium transition"
          >
            <Plus className="w-4 h-4 inline mr-1" /> New Team
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-sm">
            {error}
          </div>
        )}

        {isAddingTeam && (
          <div className="mb-6 p-5 glass-panel rounded-2xl flex items-center space-x-3">
            <input 
              type="text"
              value={newTeamName}
              onChange={e => setNewTeamName(e.target.value)}
              placeholder="e.g. Sales Team Alpha"
              className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white focus:outline-none focus:border-blue-500/50"
            />
            <button 
              onClick={handleAddTeam}
              disabled={addingLoading}
              className="bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded-xl text-sm font-medium transition"
            >
              {addingLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : "Save"}
            </button>
            <button 
              onClick={() => setIsAddingTeam(false)}
              className="bg-white/5 hover:bg-white/10 text-white px-4 py-2 rounded-xl text-sm font-medium transition"
            >
              Cancel
            </button>
          </div>
        )}

        <div className="flex flex-wrap gap-6 items-start">
          {/* Unassigned Column */}
          <div className="flex-1 min-w-[280px] max-w-sm glass-panel rounded-2xl p-4 border border-white/10">
            <h2 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4 border-b border-white/5 pb-2">
              Unassigned ({unassignedStaff.length})
            </h2>
            <div className="space-y-2">
              {unassignedStaff.map(staff => (
                <button 
                  key={staff.id}
                  onClick={() => setSelectedStaff(staff)}
                  className="w-full text-left p-3 rounded-xl bg-white/5 hover:bg-blue-500/10 hover:border-blue-500/30 border border-transparent transition group"
                >
                  <div className="font-medium text-white group-hover:text-blue-400">{staff.name}</div>
                  <div className="text-xs text-slate-500">{staff.role}</div>
                </button>
              ))}
              {unassignedStaff.length === 0 && (
                <div className="text-center py-4 text-xs text-slate-600">No unassigned staff</div>
              )}
            </div>
          </div>

          {/* Teams Columns */}
          {teams.map(team => {
            const teamStaff = staffList.filter(s => s.team_id === team.id);
            return (
              <div key={team.id} className="flex-1 min-w-[280px] max-w-sm glass-panel rounded-2xl p-4 border border-blue-500/20 bg-blue-500/5">
                <div className="flex items-center justify-between mb-4 border-b border-blue-500/10 pb-2">
                  <h2 className="text-sm font-semibold text-blue-400 uppercase tracking-wider">
                    {team.name} ({teamStaff.length})
                  </h2>
                  <button onClick={() => handleDeleteTeam(team.id)} className="text-slate-500 hover:text-red-400 transition p-1">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="space-y-2">
                  {teamStaff.map(staff => (
                    <button 
                      key={staff.id}
                      onClick={() => setSelectedStaff(staff)}
                      className="w-full text-left p-3 rounded-xl bg-white/5 hover:bg-blue-500/10 hover:border-blue-500/30 border border-transparent transition group"
                    >
                      <div className="font-medium text-white group-hover:text-blue-400">{staff.name}</div>
                      <div className="text-xs text-slate-500">{staff.role}</div>
                    </button>
                  ))}
                  {teamStaff.length === 0 && (
                    <div className="text-center py-4 text-xs text-slate-600">Empty Team</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* Assignment Modal */}
      {selectedStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="glass-panel w-full max-w-md rounded-3xl p-6 relative">
            <button
              onClick={() => setSelectedStaff(null)}
              className="absolute right-6 top-6 text-slate-400 hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
            <h2 className="text-xl font-bold text-white mb-1">Assign Team</h2>
            <p className="text-sm text-slate-400 mb-6">Select a destination for <strong className="text-white">{selectedStaff.name}</strong></p>
            
            <div className="space-y-2">
              <button
                onClick={() => handleAssignTeam(selectedStaff.id, null)}
                className={`w-full p-4 rounded-xl text-left font-medium transition ${!selectedStaff.team_id ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'bg-white/5 text-white hover:bg-white/10'}`}
              >
                Unassigned
              </button>
              {teams.map(team => (
                <button
                  key={team.id}
                  onClick={() => handleAssignTeam(selectedStaff.id, team.id)}
                  className={`w-full p-4 rounded-xl text-left font-medium transition ${selectedStaff.team_id === team.id ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' : 'bg-white/5 text-white border border-transparent hover:bg-white/10'}`}
                >
                  {team.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
