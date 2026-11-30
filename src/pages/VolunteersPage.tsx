import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  CheckCircle,
  Clock,
  MapPin,
  Phone,
  Mail,
  Award,
  Search,
  Filter,
  Plus,
  AlertCircle,
  Calendar,
  CheckCircle2,
  Shield,
  Briefcase,
  Send,
  ClipboardList
} from 'lucide-react';
import { VolunteerProfile, VolunteerTask, AssistanceRequest } from '../types';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge, UrgencyBadge } from '../components/StatusBadge';

export const VolunteersPage: React.FC = () => {
  const { user } = useAuth();
  const [volunteers, setVolunteers] = useState<VolunteerProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState<string>('All');
  const [activeTab, setActiveTab] = useState<'roster' | 'requests'>('roster');
  const [requestFilter, setRequestFilter] = useState<'all' | 'awaiting' | 'assigned' | 'completed'>('all');

  // Requests state
  const [allRequests, setAllRequests] = useState<AssistanceRequest[]>([]);
  const [pendingRequests, setPendingRequests] = useState<AssistanceRequest[]>([]);

  // Assign Task Modal
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [selectedVolunteer, setSelectedVolunteer] = useState<VolunteerProfile | null>(null);
  const [taskData, setTaskData] = useState({
    title: '',
    description: '',
    priority: 2, // High
    assistanceRequestId: '',
    deadline: ''
  });
  const [isAssigning, setIsAssigning] = useState(false);

  // New Volunteer Registration State
  const [newVolunteer, setNewVolunteer] = useState({
    fullName: '',
    email: '',
    phoneNumber: '',
    serviceArea: 'Colombo North Sector',
    skills: 'First Aid, Water Rescue, Food Distribution',
    availabilityStatus: 'Available' as 'Available' | 'Busy' | 'OffDuty',
    notes: 'Certified local emergency volunteer'
  });
  const [isRegistering, setIsRegistering] = useState(false);

  const isCoordinatorOrAdmin = user?.role === 'Coordinator' || user?.role === 'Admin' || user?.role === 'VolunteerCoordinator';
  const canDispatchVolunteers = user?.role === 'VolunteerCoordinator' || user?.role === 'Coordinator' || user?.role === 'Admin';

  const loadVolunteers = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getVolunteers();
      setVolunteers(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load volunteers roster.');
    } finally {
      setLoading(false);
    }
  };

  const loadRequestsQueue = async () => {
    try {
      const [reqs, allTasks] = await Promise.all([
        api.getRequests(),
        api.getVolunteerTasks()
      ]);

      const map = new Map<string, VolunteerTask>();
      allTasks.forEach(t => {
        if (t.assistanceRequestId) {
          map.set(t.assistanceRequestId, t);
        }
      });

      const enhancedReqs = reqs.map(r => {
        const task = map.get(r.id);
        if (task) {
          if (!(r as any).assignedVolunteerName && task.volunteerName) {
            (r as any).assignedVolunteerName = task.volunteerName;
          }
          if (!(r as any).assignedVolunteerId && (task.volunteerId || task.volunteerProfileId)) {
            (r as any).assignedVolunteerId = task.volunteerId || task.volunteerProfileId;
          }
          if (task.volunteerId) {
            (r as any).isVolunteerAssigned = true;
          }
          (r as any).volunteerTaskStatus = task.status;
          (r as any).volunteerTaskId = task.id;
        }
        return r;
      });

      setAllRequests(enhancedReqs);

      const eligibleForAssign = enhancedReqs.filter(r => 
        r.status !== 'Resolved' && r.status !== 'Rejected' && r.status !== 'Cancelled'
      );
      setPendingRequests(eligibleForAssign);
    } catch {
      // Fallback
    }
  };

  // Partition requests into categories
  const awaitingRequests = useMemo(() => {
    return allRequests.filter(r => 
      r.status !== 'Resolved' && 
      r.status !== 'Rejected' && 
      r.status !== 'Cancelled' &&
      !(r as any).isVolunteerAssigned && 
      !(r as any).assignedVolunteerId
    );
  }, [allRequests]);

  const assignedRequests = useMemo(() => {
    return allRequests.filter(r => 
      r.status !== 'Resolved' && 
      r.status !== 'Rejected' && 
      r.status !== 'Cancelled' &&
      Boolean((r as any).isVolunteerAssigned || (r as any).assignedVolunteerId)
    );
  }, [allRequests]);

  const completedRequests = useMemo(() => {
    return allRequests.filter(r => 
      r.status === 'Resolved' || 
      (r as any).volunteerTaskStatus === 'Completed'
    );
  }, [allRequests]);

  const activeRequests = useMemo(() => {
    return [...awaitingRequests, ...assignedRequests];
  }, [awaitingRequests, assignedRequests]);

  // Current requests to display based on requestFilter
  const displayedRequests = useMemo(() => {
    if (requestFilter === 'awaiting') return awaitingRequests;
    if (requestFilter === 'assigned') return assignedRequests;
    if (requestFilter === 'completed') return completedRequests;
    return activeRequests; // 'all' shows all active
  }, [requestFilter, awaitingRequests, assignedRequests, completedRequests, activeRequests]);

  useEffect(() => {
    loadVolunteers();
    loadRequestsQueue();
  }, []);

  const openTaskModal = async (v: VolunteerProfile, preselectedReqId?: string) => {
    setSelectedVolunteer(v);
    setShowTaskModal(true);
    setTaskData({
      title: `Emergency Dispatch: Relief Support`,
      description: `Assist on-ground coordination in ${v.serviceArea}. Ensure safety protocols are upheld.`,
      priority: 2,
      assistanceRequestId: preselectedReqId || '',
      deadline: new Date(Date.now() + 24 * 3600 * 1000).toISOString().split('T')[0]
    });
    try {
      const reqs = await api.getRequests();
      const eligible = reqs.filter(r => r.status !== 'Resolved' && r.status !== 'Rejected' && r.status !== 'Cancelled');
      setPendingRequests(eligible);
      if (preselectedReqId) {
        const found = reqs.find(r => r.id === preselectedReqId);
        if (found) {
          setTaskData(prev => ({
            ...prev,
            assistanceRequestId: found.id,
            title: `Deliver ${found.title || found.category} Relief`,
            description: `Deliver emergency aid to ${found.citizenName} at ${found.address || found.location || 'Reported Location'}. Affected: ${found.affectedCount || 1} person(s).`
          }));
        }
      } else if (eligible.length > 0) {
        setTaskData(prev => ({ ...prev, assistanceRequestId: eligible[0].id }));
      }
    } catch {
      // Fallback
    }
  };

  const handleAssignTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVolunteer) return;

    setIsAssigning(true);
    setError(null);
    try {
      await api.assignVolunteerTask({
        volunteerProfileId: selectedVolunteer.id,
        assistanceRequestId: taskData.assistanceRequestId || undefined,
        title: taskData.title,
        description: taskData.description,
        priority: Number(taskData.priority),
        deadline: taskData.deadline ? new Date(taskData.deadline).toISOString() : undefined
      });
      setSuccessMsg(`Task successfully assigned to ${selectedVolunteer.fullName}! Status updated to "Volunteer Assigned".`);
      setShowTaskModal(false);
      await loadVolunteers();
      await loadRequestsQueue();
    } catch (err: any) {
      setError(err.message || 'Failed to assign volunteer task.');
    } finally {
      setIsAssigning(false);
    }
  };

  const handleRegisterVolunteer = (e: React.FormEvent) => {
    e.preventDefault();
    setIsRegistering(true);
    try {
      const skillsArr = newVolunteer.skills.split(',').map(s => s.trim()).filter(Boolean);
      const newV: VolunteerProfile = {
        id: `vol-${Date.now()}`,
        userId: `u-vol-${Date.now()}`,
        fullName: newVolunteer.fullName,
        email: newVolunteer.email,
        phone: newVolunteer.phoneNumber,
        serviceArea: newVolunteer.serviceArea,
        skills: skillsArr,
        availabilityStatus: newVolunteer.availabilityStatus,
        completedTasksCount: 0,
        rating: 5.0,
        createdAt: new Date().toISOString()
      };
      setVolunteers([newV, ...volunteers]);
      setSuccessMsg(`Volunteer ${newVolunteer.fullName} successfully registered to the field roster!`);
      setShowRegisterModal(false);
      setNewVolunteer({
        fullName: '',
        email: '',
        phoneNumber: '',
        serviceArea: 'Colombo North Sector',
        skills: 'First Aid, Water Rescue, Food Distribution',
        availabilityStatus: 'Available',
        notes: ''
      });
    } catch {
      setError('Failed to register volunteer.');
    } finally {
      setIsRegistering(false);
    }
  };

  const filteredVolunteers = volunteers.filter(v => {
    const matchesSearch = v.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          v.serviceArea.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          v.skills.some(s => s.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesAvail = availabilityFilter === 'All' ? true : v.availabilityStatus === availabilityFilter;
    return matchesSearch && matchesAvail;
  });

  const availableCount = volunteers.filter(v => v.availabilityStatus === 'Available').length;
  const busyCount = volunteers.filter(v => v.availabilityStatus === 'Busy').length;
  const totalTasksCompleted = volunteers.reduce((acc, v) => acc + v.completedTasksCount, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-blue-500/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400">
              <Users className="w-6 h-6" />
            </span>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Volunteer Force & Field Dispatch
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Certified field volunteers, active mission readiness, and AI-assisted skills deployment.
          </p>
        </div>

        {canDispatchVolunteers && (
          <button
            onClick={() => setShowRegisterModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 dark:bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/20 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Register Field Volunteer
          </button>
        )}
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Registered Volunteers</p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">{volunteers.length}</p>
          <p className="text-[11px] text-blue-600 dark:text-blue-400 mt-1">Verified community responders</p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Ready & Available</p>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">{availableCount}</p>
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">Standing by for immediate dispatch</p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Active on Missions</p>
          <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">{busyCount}</p>
          <p className="text-[11px] text-slate-500 mt-1">Currently engaged in field tasks</p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Completed Missions</p>
          <p className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">{totalTasksCompleted}</p>
          <p className="text-[11px] text-blue-600 dark:text-blue-400 mt-1">Successful aid deliveries</p>
        </div>
      </div>

      {/* Notifications */}
      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span className="text-sm font-medium">{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="text-xs font-bold text-emerald-700 hover:underline">Dismiss</button>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-rose-600" />
            <span className="text-sm font-medium">{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-xs font-bold text-rose-700 hover:underline">Dismiss</button>
        </div>
      )}

      {/* View Mode Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-px">
        <button
          onClick={() => setActiveTab('roster')}
          className={`flex items-center gap-2.5 px-4 py-3 text-sm font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === 'roster'
              ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Volunteer Brigade & Roster</span>
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
              activeTab === 'roster'
                ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
            }`}
          >
            {volunteers.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('requests')}
          className={`flex items-center gap-2.5 px-4 py-3 text-sm font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === 'requests'
              ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          <ClipboardList className="w-4 h-4" />
          <span>Active Relief Requests for Dispatch</span>
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
              activeTab === 'requests'
                ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
            }`}
          >
            {activeRequests.length}
          </span>
        </button>
      </div>

      {/* TAB 1: Volunteer Brigade & Roster */}
      {activeTab === 'roster' && (
        <div className="space-y-6">
          {/* Filter and Search Bar */}
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row gap-4 justify-between items-center">
            <div className="relative w-full md:w-96">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search volunteers by name, skill, or service area..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <Filter className="w-4 h-4 text-slate-400" />
              <span className="text-xs font-medium text-slate-500">Status:</span>
              {['All', 'Available', 'Busy', 'OffDuty'].map(status => (
                <button
                  key={status}
                  onClick={() => setAvailabilityFilter(status)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    availabilityFilter === status
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          {/* Volunteer Cards Grid */}
          {loading ? (
            <div className="p-12 text-center">
              <div className="w-8 h-8 border-3 border-blue-500 dark:border-blue-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm text-slate-500">Loading volunteer brigade...</p>
            </div>
          ) : filteredVolunteers.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <Users className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">No volunteers match your criteria</h3>
              <p className="text-xs text-slate-500 mt-1">Try modifying the search filter or availability toggle.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredVolunteers.map(v => {
                const isAvail = v.availabilityStatus === 'Available';
                const isBusy = v.availabilityStatus === 'Busy';

                return (
                  <div
                    key={v.id}
                    className="flex flex-col justify-between p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-blue-500 dark:border-blue-400/50 transition-all duration-200"
                  >
                    <div>
                      {/* Top card header */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-500 to-emerald-600 text-white flex items-center justify-center font-bold text-base shadow-xs shadow-blue-500/20">
                            {v.fullName.charAt(0)}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <h3 className="text-base font-bold text-slate-900 dark:text-white">{v.fullName}</h3>
                              {v.isVerified && (
                                <span title="Verified Background Check">
                                  <Shield className="w-4 h-4 text-blue-500 dark:text-blue-400 shrink-0" />
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                              <span>{v.serviceArea}</span>
                            </div>
                          </div>
                        </div>

                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider shrink-0 ${
                            isAvail
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                              : isBusy
                              ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                              : 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border border-slate-500/20'
                          }`}
                        >
                          {v.availabilityStatus}
                        </span>
                      </div>

                      {/* Skills badges */}
                      <div className="mt-4 space-y-1.5">
                        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                          Certified Skills & Capabilities
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {v.skills.map((skill, idx) => (
                            <span
                              key={idx}
                              className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60 text-xs font-medium"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Contact and history stats */}
                      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-400">
                        <div className="flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          <span className="truncate">{v.phone}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Award className="w-3.5 h-3.5 text-amber-500" />
                          <span>{v.completedTasksCount} missions completed</span>
                        </div>
                      </div>
                    </div>

                    {/* Volunteer Coordinator / Coordinator dispatch button */}
                    {canDispatchVolunteers && (
                      <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800">
                        <button
                          onClick={() => openTaskModal(v)}
                          className="w-full py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 bg-[#2563eb] hover:bg-blue-600 text-white shadow-xs shadow-blue-600/20 transition-all cursor-pointer"
                        >
                          <Briefcase className="w-3.5 h-3.5" />
                          Assign Field Mission
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Relief Requests & Field Dispatch */}
      {activeTab === 'requests' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ClipboardList className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  Field Dispatch Management
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Track relief petitions through Mobilization, Volunteer Assignment, and Field Delivery.
                </p>
              </div>

              {/* Filter Pills */}
              <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl self-start sm:self-auto">
                <button
                  onClick={() => setRequestFilter('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    requestFilter === 'all'
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span>All Active</span>
                  <span className="px-1.5 py-0.5 rounded-full text-[11px] bg-slate-200 dark:bg-slate-600 text-slate-800 dark:text-slate-200 font-bold">
                    {activeRequests.length}
                  </span>
                </button>

                <button
                  onClick={() => setRequestFilter('awaiting')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    requestFilter === 'awaiting'
                      ? 'bg-white dark:bg-slate-700 text-amber-600 dark:text-amber-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span>Awaiting Volunteer</span>
                  <span className="px-1.5 py-0.5 rounded-full text-[11px] bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 font-bold">
                    {awaitingRequests.length}
                  </span>
                </button>

                <button
                  onClick={() => setRequestFilter('assigned')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    requestFilter === 'assigned'
                      ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span>Volunteer Assigned</span>
                  <span className="px-1.5 py-0.5 rounded-full text-[11px] bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 font-bold">
                    {assignedRequests.length}
                  </span>
                </button>

                <button
                  onClick={() => setRequestFilter('completed')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    requestFilter === 'completed'
                      ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span>Completed</span>
                  <span className="px-1.5 py-0.5 rounded-full text-[11px] bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 font-bold">
                    {completedRequests.length}
                  </span>
                </button>
              </div>
            </div>

            {/* Request Cards Grid */}
            {displayedRequests.length === 0 ? (
              <div className="p-8 text-center rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                {requestFilter === 'completed' ? (
                  <p>No completed delivery missions yet.</p>
                ) : requestFilter === 'assigned' ? (
                  <p>No missions currently assigned to volunteers. Select "Awaiting Volunteer" to deploy field volunteers.</p>
                ) : requestFilter === 'awaiting' ? (
                  <div>
                    <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                    <p className="font-semibold text-slate-700 dark:text-slate-300">All relief petitions have been assigned to volunteers!</p>
                  </div>
                ) : (
                  <p>No active assistance requests currently in queue.</p>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {displayedRequests.map(req => {
                  const isAssigned = Boolean((req as any).isVolunteerAssigned || (req as any).assignedVolunteerId);
                  const isResolved = req.status === 'Resolved' || (req as any).volunteerTaskStatus === 'Completed';
                  const volName = (req as any).assignedVolunteerName || 'Field Volunteer';
                  const taskStatus = (req as any).volunteerTaskStatus || 'Assigned';

                  return (
                    <div
                      key={req.id}
                      className={`p-4 rounded-xl border space-y-2.5 flex flex-col justify-between transition-all ${
                        isResolved
                          ? 'bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800'
                          : isAssigned
                          ? 'bg-blue-50/20 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800/60 shadow-xs'
                          : 'bg-slate-50/80 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/80'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          {/* Visual Status Indicator */}
                          {isResolved ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Completed
                            </span>
                          ) : isAssigned ? (
                            taskStatus === 'Accepted' || taskStatus === 'InProgress' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Request Accepted
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
                                <Shield className="w-3.5 h-3.5 text-blue-600" /> Volunteer Assigned
                              </span>
                            )
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                              <Clock className="w-3.5 h-3.5 text-amber-600" /> Awaiting Volunteer
                            </span>
                          )}

                          <UrgencyBadge urgency={req.urgency} size="sm" />
                        </div>

                        <h4 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
                          {req.title || `${req.category} Assistance`}
                        </h4>

                        <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1">
                          <p className="flex items-center gap-1.5 truncate">
                            <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{req.citizenName} ({req.affectedCount || 1} people)</span>
                          </p>
                          <p className="flex items-center gap-1.5 truncate text-[11px] text-slate-500">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{req.address || req.location || 'Reported Location'}</span>
                          </p>
                        </div>

                        {/* Assigned Volunteer Details Box */}
                        {isAssigned && !isResolved && (
                          <div className="mt-2 p-2.5 rounded-xl bg-white dark:bg-slate-800/80 border border-blue-200/70 dark:border-blue-800/50 space-y-1 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] text-slate-500">Assigned Volunteer:</span>
                              <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1">
                                <Users className="w-3 h-3 text-blue-500" />
                                {volName}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-slate-500">Mission Progress:</span>
                              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                {taskStatus === 'Accepted'
                                  ? 'Accepted & Mobilizing'
                                  : taskStatus === 'InProgress'
                                  ? 'En Route to Location'
                                  : 'Assigned (Awaiting Acceptance)'}
                              </span>
                            </div>
                          </div>
                        )}

                        {/* Completed Delivery Box */}
                        {isResolved && (
                          <div className="mt-2 p-2 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200/50 text-[11px] text-emerald-800 dark:text-emerald-300 flex items-center justify-between">
                            <span>Delivered by: <strong>{volName}</strong></span>
                            <span className="text-emerald-600 font-bold">Relief Delivered</span>
                          </div>
                        )}
                      </div>

                      {/* Action Buttons */}
                      <div className="mt-2 pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
                        {!isAssigned && !isResolved && (
                          <button
                            onClick={() => {
                              const availVol = volunteers.find(v => v.availabilityStatus === 'Available') || volunteers[0];
                              if (availVol) openTaskModal(availVol, req.id);
                            }}
                            className="w-full py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1.5 shadow-xs"
                          >
                            <Send className="w-3.5 h-3.5" />
                            Deploy / Assign Volunteer
                          </button>
                        )}

                        {isAssigned && !isResolved && (
                          <button
                            onClick={() => {
                              const curVol = volunteers.find(v => v.id === (req as any).assignedVolunteerId) || volunteers[0];
                              if (curVol) openTaskModal(curVol, req.id);
                            }}
                            className="w-full py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold text-xs transition cursor-pointer flex items-center justify-center gap-1.5 shadow-xs"
                          >
                            <Users className="w-3.5 h-3.5 text-blue-600" />
                            Reassign Volunteer
                          </button>
                        )}

                        {isResolved && (
                          <div className="text-center py-1 text-xs text-slate-400 font-medium">
                            Mission Successfully Closed
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: Assign Task */}
      {showTaskModal && selectedVolunteer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-800 shadow-xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-1">Dispatch Field Mission</h2>
            <p className="text-xs text-slate-500 mb-4">
              Deploying relief aid and emergency tasks to certified volunteer responders.
            </p>

            <form onSubmit={handleAssignTask} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Assigned Field Responder *</label>
                <select
                  value={selectedVolunteer.id}
                  onChange={e => {
                    const found = volunteers.find(v => v.id === e.target.value);
                    if (found) setSelectedVolunteer(found);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-white"
                >
                  {volunteers.map(v => (
                    <option key={v.id} value={v.id}>
                      {v.fullName} ({v.availabilityStatus} - {v.serviceArea})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Mission Title *</label>
                <input
                  required
                  type="text"
                  value={taskData.title}
                  onChange={e => setTaskData({ ...taskData, title: e.target.value })}
                  placeholder="e.g. Distribute First Aid and Clean Water"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Link to Assistance Request (optional)</label>
                <select
                  value={taskData.assistanceRequestId}
                  onChange={e => setTaskData({ ...taskData, assistanceRequestId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                >
                  <option value="">-- General Field Assignment --</option>
                  {pendingRequests.map(req => (
                    <option key={req.id} value={req.id}>
                      {req.title} ({req.citizenName} - {req.category})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Priority Urgency *</label>
                  <select
                    value={taskData.priority}
                    onChange={e => setTaskData({ ...taskData, priority: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                  >
                    <option value={0}>Low</option>
                    <option value={1}>Medium</option>
                    <option value={2}>High</option>
                    <option value={3}>Critical</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Target Completion Deadline</label>
                  <input
                    type="date"
                    value={taskData.deadline}
                    onChange={e => setTaskData({ ...taskData, deadline: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Mission Instructions *</label>
                <textarea
                  required
                  rows={3}
                  value={taskData.description}
                  onChange={e => setTaskData({ ...taskData, description: e.target.value })}
                  placeholder="Detail exact delivery coordinates, safety procedures, contact persons..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowTaskModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAssigning}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-blue-600 dark:bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 text-white shadow-xs"
                >
                  {isAssigning ? 'Dispatching...' : 'Confirm Dispatch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Register New Volunteer */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 max-w-lg w-full border border-slate-200 dark:border-slate-800 shadow-2xl">
            <h3 className="text-lg font-black text-slate-900 dark:text-white mb-1">
              Enroll Verified Field Volunteer
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Add a new community responder to the certified roster with skills profile and service sector.
            </p>

            <form onSubmit={handleRegisterVolunteer} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ruwan Jayawardena"
                  value={newVolunteer.fullName}
                  onChange={e => setNewVolunteer({ ...newVolunteer, fullName: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Mobile Phone *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="+94 77 123 4567"
                    value={newVolunteer.phoneNumber}
                    onChange={e => setNewVolunteer({ ...newVolunteer, phoneNumber: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="volunteer@sahaya.org"
                    value={newVolunteer.email}
                    onChange={e => setNewVolunteer({ ...newVolunteer, email: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Assigned District / Service Area *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Kalutara River Basin, Western Province"
                  value={newVolunteer.serviceArea}
                  onChange={e => setNewVolunteer({ ...newVolunteer, serviceArea: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Skills & Certifications (comma separated)
                </label>
                <input
                  type="text"
                  placeholder="First Aid, Boat Rescue, Driving (Heavy), Logistics"
                  value={newVolunteer.skills}
                  onChange={e => setNewVolunteer({ ...newVolunteer, skills: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Initial Availability
                </label>
                <select
                  value={newVolunteer.availabilityStatus}
                  onChange={e => setNewVolunteer({ ...newVolunteer, availabilityStatus: e.target.value as any })}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white cursor-pointer"
                >
                  <option value="Available">Available (Ready for Immediate Dispatch)</option>
                  <option value="Busy">Busy (Engaged in Field Training)</option>
                  <option value="OffDuty">OffDuty (Reserve Roster)</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowRegisterModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isRegistering}
                  className="px-5 py-2 rounded-xl bg-blue-600 dark:bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 text-white font-bold text-xs shadow-xs"
                >
                  {isRegistering ? 'Registering...' : 'Enroll to Field Roster'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
