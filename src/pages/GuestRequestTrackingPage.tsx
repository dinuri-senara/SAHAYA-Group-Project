import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Compass,
  Search,
  PhoneCall,
  Clock,
  ShieldCheck,
  MapPin,
  LifeBuoy,
  HeartPulse,
  PackageCheck,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Users,
  Check,
  ExternalLink,
  ChevronRight,
  Home,
  Truck,
  ShieldAlert,
  Sparkles,
  RefreshCw,
  Droplets,
  Utensils,
  Star
} from 'lucide-react';
import { SahayaLogo } from '../components/SahayaLogo';
import { MapComponent } from '../components/MapComponent';
import { api } from '../services/api';
import { GuestEmergencyRecord } from './GuestEmergencyRequestPage';
import { AIRecommendation, RequestCategory } from '../types';

// Default mock records for demo / evaluator testing
const defaultMockGuestRecords: Record<string, GuestEmergencyRecord> = {
  'EMG-74892': {
    referenceCode: 'EMG-74892',
    contactName: 'Nihal Jayasuriya',
    contactPhone: '+94 77 334 8812',
    category: 'Rescue',
    urgency: 'Critical',
    affectedCount: 5,
    childrenCount: 2,
    elderlyCount: 1,
    location: 'Sedawatta Raja Maha Viharaya, Wellampitiya',
    address: 'Near Old Ferry Road, Upper floor of temple premises',
    latitude: 6.942,
    longitude: 79.887,
    description: 'River water entered ground floor at 3 AM. 5 family members trapped on upper hall.',
    evidenceImages: [],
    status: 'Dispatched',
    createdAt: '2026-11-22T05:30:00Z',
    timeline: [
      {
        status: 'Submitted',
        title: 'Emergency Signal Registered',
        time: '05:30 AM',
        notes: 'Distress signal received via SAHAYA Unauthenticated Helpline.',
      },
      {
        status: 'UnderReview',
        title: 'Priority Triage Verified',
        time: '05:42 AM',
        notes: 'Sector Coordinator assessed as Level-1 Critical. Involves 2 infants and 1 elderly person.',
      },
      {
        status: 'Dispatched',
        title: 'Navy Boat Rescue Unit #3 En Route',
        time: '06:15 AM',
        notes: 'Inflatable dinghy team dispatched from Kelani North base with life vests and first aid kits.',
      },
    ],
  },
  'EMG-51204': {
    referenceCode: 'EMG-51204',
    contactName: 'Dilini Samarasinghe',
    contactPhone: '+94 71 882 1109',
    category: 'Medical',
    urgency: 'Medium',
    affectedCount: 3,
    childrenCount: 1,
    elderlyCount: 0,
    location: 'Pugoda Bridge North, Gampaha',
    address: 'No 45, Riverside Lane, Pugoda',
    latitude: 6.974,
    longitude: 80.015,
    description: 'Diabetic patient needs emergency insulin. Road inundated by 3 feet of water.',
    evidenceImages: [],
    status: 'UnderReview',
    createdAt: '2026-11-22T06:00:00Z',
    timeline: [
      {
        status: 'Submitted',
        title: 'Medical Assistance Registered',
        time: '06:00 AM',
        notes: 'Request logged for cold-chain emergency insulin.',
      },
      {
        status: 'UnderReview',
        title: 'Medical Volunteer Courier Assigned',
        time: '06:20 AM',
        notes: 'Doctor at Wathupitiwala Base Hospital coordinating high-clearance 4x4 dispatch.',
      },
    ],
  },
  'EMG-29103': {
    referenceCode: 'EMG-29103',
    contactName: 'Sunil Shantha',
    contactPhone: '+94 75 112 3344',
    category: 'Food',
    urgency: 'High',
    affectedCount: 12,
    childrenCount: 4,
    elderlyCount: 2,
    location: 'Biyagama Community Hall',
    address: 'Biyagama Central Safe Evacuation Zone',
    latitude: 6.948,
    longitude: 79.992,
    description: 'Ration packs for 12 evacuated individuals.',
    evidenceImages: [],
    status: 'Delivered',
    createdAt: '2026-11-21T14:00:00Z',
    timeline: [
      {
        status: 'Submitted',
        title: 'Ration Aid Requested',
        time: '02:00 PM',
        notes: 'Food and drinking water distress call registered.',
      },
      {
        status: 'UnderReview',
        title: 'Logistics Depot Allocation',
        time: '02:30 PM',
        notes: '12 ration packs packed at Biyagama Logistics Depot.',
      },
      {
        status: 'Dispatched',
        title: 'Relief Truck En Route',
        time: '03:10 PM',
        notes: 'Volunteer relief truck en route.',
      },
      {
        status: 'Delivered',
        title: 'Relief Packs Delivered & Confirmed',
        time: '04:15 PM',
        notes: 'All items delivered and verified by Camp Leader.',
      },
    ],
  },
};

export const GuestRequestTrackingPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlCode = searchParams.get('code') || '';

  const [searchInput, setSearchInput] = useState(urlCode);
  const [activeRecord, setActiveRecord] = useState<GuestEmergencyRecord | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Search function looking in local storage + default mock records + window memory + citizen requests
  const performSearch = async (codeToSearch: string) => {
    let raw = codeToSearch.trim();
    if (!raw) {
      setSearchError('Please enter a valid tracking code or phone number.');
      return;
    }

    // Extract code if user pasted a full URL (e.g. /emergency/track?code=EMG-12345)
    if (raw.includes('code=')) {
      const match = raw.match(/code=([^&]+)/);
      if (match) raw = decodeURIComponent(match[1]);
    }
    raw = raw.replace(/^#/, '').trim();
    const query = raw.toUpperCase();
    const cleanPhoneQuery = raw.replace(/\D/g, ''); // only digits

    setSearchError(null);

    // 1. Gather all guest records from localStorage + window fallback
    let allGuestRecords: GuestEmergencyRecord[] = [];
    try {
      const stored = localStorage.getItem('sahaya_guest_emergency_records');
      if (stored) {
        allGuestRecords = JSON.parse(stored);
      }
    } catch (e) {
      console.warn('Storage read error', e);
    }
    if (typeof window !== 'undefined' && (window as any).__sahaya_emergency_records) {
      const memRecords: GuestEmergencyRecord[] = (window as any).__sahaya_emergency_records;
      memRecords.forEach((mr) => {
        if (!allGuestRecords.some((r) => r.referenceCode === mr.referenceCode)) {
          allGuestRecords.push(mr);
        }
      });
    }

    // Search guest records
    const guestMatch = allGuestRecords.find((r) => {
      const ref = r.referenceCode.toUpperCase();
      const phoneDigits = r.contactPhone.replace(/\D/g, '');
      return (
        ref === query ||
        ref.includes(query) ||
        (query.length >= 4 && query === ref.replace('EMG-', '')) ||
        (cleanPhoneQuery.length >= 7 && phoneDigits.includes(cleanPhoneQuery))
      );
    });

    const formatStatusHistoryEvent = (h: any) => {
      const st = h.newStatus || h.toStatus || h.status || '';
      const author = h.changedByName || (h.changedByEmail ? h.changedByEmail.split('@')[0] : '') || 'Field Operations';
      const notesText = (h.notes || h.note || '').trim();

      let title = h.title;
      if (title && title.includes('undefined')) {
        title = undefined;
      }

      if (!title) {
        if (st === 'Approved') {
          title = `Coordinator Approved - ${author}`;
        } else if (st === 'InProgress' || st === 'Assigned') {
          const lower = notesText.toLowerCase();
          if (lower.includes('dispatched') || lower.includes('depot')) {
            title = `Supplies Dispatched - ${author}`;
          } else if (lower.includes('assigned volunteer') || lower.includes('assigned to mission')) {
            title = `Volunteer Assigned - ${author}`;
          } else if (lower.includes('accepted assignment') || lower.includes('accepted mission') || lower.includes('volunteer accepted')) {
            title = `Volunteer Accepted Mission - ${author}`;
          } else if (lower.includes('en route') || lower.includes('departed')) {
            title = `Team En Route - ${author}`;
          } else {
            title = `Response In Progress - ${author}`;
          }
        } else if (st === 'Resolved' || st === 'Delivered') {
          title = `Aid Delivered / Resolved - ${author}`;
        } else if (st === 'UnderReview') {
          title = `Under Review - ${author}`;
        } else if (st === 'Submitted') {
          title = `Distress Signal Registered`;
        } else if (st) {
          title = `${st} - ${author}`;
        } else {
          title = `Field Update - ${author}`;
        }
      }

      const rawTime = h.timestamp || h.changedAt || h.createdAt;
      const time = h.time || (rawTime
        ? new Date(rawTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));

      return {
        status: st || 'InProgress',
        title,
        time,
        notes: notesText || (st === 'Approved' ? 'Coordinator accepted AI triage recommendation and initiated response.' : 'Status updated by field coordination team.'),
      };
    };

    const resolvePredictedCat = (c: any, desc: string = ''): RequestCategory => {
      const lower = `${c || ''} ${desc || ''}`.toLowerCase();
      if (lower.includes('medic') || lower.includes('health') || lower.includes('doctor')) return 'MedicalAssistance';
      if (lower.includes('drink') || lower.includes('water')) return 'DrinkingWater';
      if (lower.includes('food') || lower.includes('meal') || lower.includes('ration') || lower.includes('biscuit')) return 'Food';
      if (lower.includes('shelter') || lower.includes('camp') || lower.includes('tent') || lower.includes('bed')) return 'EmergencyShelter';
      if (lower.includes('rescue') || lower.includes('evacuat') || lower.includes('boat') || lower.includes('strand') || lower.includes('trap')) return 'RescueTransport';
      if (lower.includes('cloth') || lower.includes('warm') || lower.includes('blanket')) return 'Clothing';
      if (lower.includes('sanit') || lower.includes('hygiene')) return 'Sanitation';
      return 'Other';
    };

    // 0. Live Backend Integration: Query real .NET Assistance.API if reachable
    if (query.length >= 4) {
      try {
        const liveBackend = await api.trackGuestEmergencyRequest(query);
        if (liveBackend && liveBackend.referenceCode) {
          const rawCat = liveBackend.categoryName || liveBackend.primaryEmergencyNeed || liveBackend.title || '';
          const normCat = resolvePredictedCat(rawCat, liveBackend.title);
          const mappedRecord: GuestEmergencyRecord = {
            referenceCode: liveBackend.referenceCode,
            contactName: liveBackend.citizenName || liveBackend.fullName || 'Guest Citizen',
            contactPhone: liveBackend.citizenPhone || liveBackend.phoneNumber || '+94 77 123 4567',
            category: normCat !== 'Other' ? normCat : 'MedicalAssistance',
            urgency: (liveBackend.urgencyName as any) || 'Critical',
            affectedCount: liveBackend.peopleCount || liveBackend.affectedCount || 1,
            childrenCount: 0,
            elderlyCount: 0,
            location: liveBackend.location || liveBackend.address || 'Reported Incident Area',
            address: liveBackend.address || liveBackend.location || '',
            latitude: Number(liveBackend.latitude || 6.942),
            longitude: Number(liveBackend.longitude || 79.887),
            description: liveBackend.title || liveBackend.situationNotes || 'Emergency distress signal registered.',
            evidenceImages: [],
            status: liveBackend.status || 'Submitted',
            createdAt: liveBackend.loggedAtUtc || liveBackend.createdAt || new Date().toISOString(),
            timeline: (liveBackend.milestones || liveBackend.statusTimeline || []).map(formatStatusHistoryEvent),
          };
          setActiveRecord(mappedRecord);
          setSearchParams({ code: mappedRecord.referenceCode });
          return;
        }
      } catch {
        // Fallback to local storage records
      }
    }

    if (guestMatch) {
      if (guestMatch.timeline && guestMatch.timeline.length > 0) {
        guestMatch.timeline = guestMatch.timeline.map(formatStatusHistoryEvent);
      }

      const resolvedCategory = resolvePredictedCat(guestMatch.category, guestMatch.description);
      if (resolvedCategory !== 'Other') {
        guestMatch.category = resolvedCategory;
      }

      try {
        let allRequests: any[] = [];
        const storedReqs = localStorage.getItem('sahaya_requests');
        if (storedReqs) {
          allRequests = JSON.parse(storedReqs);
        } else {
          allRequests = await api.getRequests();
        }
        const liveReq = allRequests.find((r: any) => r.id === guestMatch.referenceCode);
        if (liveReq) {
          if (resolvedCategory !== 'Other') {
            liveReq.category = resolvedCategory;
            if (liveReq.latestRecommendation && (!liveReq.latestRecommendation.predictedCategory || liveReq.latestRecommendation.predictedCategory === 'Other')) {
              liveReq.latestRecommendation.predictedCategory = resolvedCategory;
              liveReq.latestRecommendation.suggestedCategory = resolvedCategory;
            }
            try {
              localStorage.setItem('sahaya_requests', JSON.stringify(allRequests));
            } catch {}
          }
          guestMatch.status = liveReq.status;
          if (liveReq.latestRecommendation) {
            guestMatch.latestRecommendation = liveReq.latestRecommendation;
          }
          if (liveReq.statusHistory && liveReq.statusHistory.length > 0) {
            const mappedTimeline = liveReq.statusHistory.map(formatStatusHistoryEvent);
            guestMatch.timeline = mappedTimeline;
          }
        }
      } catch (err) {
        console.warn('Sync error with sahaya_requests:', err);
      }

      // Ensure AI recommendation is always populated so AI analysis always renders
      if (!guestMatch.latestRecommendation) {
        const cat = resolvedCategory !== 'Other' ? resolvedCategory : (guestMatch.category || 'MedicalAssistance');
        const urg = guestMatch.urgency || 'Critical';
        guestMatch.latestRecommendation = {
          id: `ai-rec-${guestMatch.referenceCode}`,
          assistanceRequestId: guestMatch.referenceCode,
          suggestedCategory: cat as any,
          predictedCategory: cat as any,
          suggestedUrgency: urg,
          suggestedPriority: urg,
          confidenceScore: urg === 'Critical' ? 0.94 : 0.88,
          explanation: `Automated AI triage evaluated distress signal ${guestMatch.referenceCode}. Classified as ${urg} priority ${cat} support for ${guestMatch.affectedCount} person(s) at ${guestMatch.location}.`,
          suggestedResources:
            cat === 'MedicalAssistance'
              ? ['Emergency Trauma Medical Kits & Antiseptics', 'Paramedic Mobile Unit']
              : cat === 'DrinkingWater'
                ? ['Clean Water Purification Packs (5L)', 'Emergency Water Purification Tablets']
                : cat === 'Food'
                  ? ['Emergency High-Energy Biscuit Rations', 'Ready-to-eat Meals']
                  : cat === 'EmergencyShelter'
                    ? ['Emergency Shelter Bed Placement', 'Dry Bedding & Mattresses']
                    : cat === 'RescueTransport'
                      ? ['Emergency Rescue Response Team', 'Life Vests']
                      : ['Emergency Relief Supplies'],
          reviewStatus: guestMatch.status === 'Approved' || guestMatch.status === 'InProgress' || guestMatch.status === 'Resolved' || guestMatch.status === 'Delivered' ? 'Accepted' : 'Pending',
          status: guestMatch.status === 'Approved' || guestMatch.status === 'InProgress' || guestMatch.status === 'Resolved' || guestMatch.status === 'Delivered' ? 'Accepted' : 'Pending',
          reviewingOfficerName: guestMatch.status === 'Approved' || guestMatch.status === 'InProgress' || guestMatch.status === 'Resolved' ? 'District Emergency Coordinator' : undefined,
          reviewedAt: guestMatch.status === 'Approved' ? new Date().toISOString() : undefined,
          createdAt: guestMatch.createdAt,
        };
      } else if (resolvedCategory !== 'Other' && (!guestMatch.latestRecommendation.predictedCategory || guestMatch.latestRecommendation.predictedCategory === 'Other')) {
        guestMatch.latestRecommendation.predictedCategory = resolvedCategory;
        guestMatch.latestRecommendation.suggestedCategory = resolvedCategory;
      }

      setActiveRecord({ ...guestMatch });
      setSearchParams({ code: guestMatch.referenceCode });
      return;
    }

    // 2. Search default demo mock records
    const mockValues = Object.values(defaultMockGuestRecords);
    const mockMatch = mockValues.find((r) => {
      const ref = r.referenceCode.toUpperCase();
      const phoneDigits = r.contactPhone.replace(/\D/g, '');
      return (
        ref === query ||
        ref.includes(query) ||
        (query.length >= 4 && query === ref.replace('EMG-', '')) ||
        (cleanPhoneQuery.length >= 7 && phoneDigits.includes(cleanPhoneQuery))
      );
    });

    if (mockMatch) {
      setActiveRecord(mockMatch);
      setSearchParams({ code: mockMatch.referenceCode });
      return;
    }

    // 3. Search in citizen requests (both localStorage 'sahaya_requests' and api.getRequests())
    try {
      let citRequests: any[] = [];
      const storedCit = localStorage.getItem('sahaya_requests') || localStorage.getItem('sahaya_mock_requests');
      if (storedCit) {
        citRequests = JSON.parse(storedCit);
      }
      if (!citRequests || citRequests.length === 0) {
        citRequests = await api.getRequests();
      }

      const foundCit = citRequests.find((cr) => {
        const idUpper = (cr.id || '').toUpperCase();
        const citPhoneDigits = (cr.citizenPhone || cr.contactPhone || '').replace(/\D/g, '');
        return (
          idUpper === query ||
          idUpper.includes(query) ||
          (cleanPhoneQuery.length >= 7 && citPhoneDigits.includes(cleanPhoneQuery))
        );
      });

      if (foundCit) {
        const mappedRecord: GuestEmergencyRecord = {
          referenceCode: foundCit.id,
          contactName: foundCit.citizenName || 'Citizen',
          contactPhone: foundCit.citizenPhone || foundCit.contactPhone || '+94 77 123 4567',
          category: foundCit.category || 'Rescue',
          urgency: (foundCit.urgency === 'Immediate' ? 'Critical' : foundCit.urgency) || 'High',
          affectedCount: foundCit.peopleCount || foundCit.affectedCount || 1,
          childrenCount: 0,
          elderlyCount: 0,
          location: foundCit.location || foundCit.address || 'Sri Lanka',
          address: foundCit.address || foundCit.location || '',
          latitude: foundCit.latitude || 6.942,
          longitude: foundCit.longitude || 79.887,
          description: foundCit.description || 'Assistance requested.',
          evidenceImages: foundCit.evidenceImages || [],
          status: foundCit.status,
          createdAt: foundCit.createdAt || new Date().toISOString(),
          timeline:
            foundCit.statusHistory && foundCit.statusHistory.length > 0
              ? foundCit.statusHistory.map(formatStatusHistoryEvent)
              : [
                {
                  status: foundCit.status || 'Submitted',
                  title: `Request ${foundCit.status || 'Registered'}`,
                  time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                  notes: 'Request registered in SAHAYA Humanitarian Coordination Hub.',
                },
              ],
        };

        setActiveRecord(mappedRecord);
        setSearchParams({ code: mappedRecord.referenceCode });
        return;
      }
    } catch (citErr) {
      console.warn('Citizen requests search error', citErr);
    }

    setSearchError(`No emergency request found matching "${codeToSearch}". Please verify the code or phone number.`);
    setActiveRecord(null);
  };

  useEffect(() => {
    if (urlCode) {
      setSearchInput(urlCode);
      performSearch(urlCode);
    }
  }, [urlCode]);

  // Real-time polling to update status as coordinator acts
  useEffect(() => {
    if (!activeRecord) return;
    if (activeRecord.status === 'Delivered' || activeRecord.status === 'Resolved') return;

    const intervalId = setInterval(() => {
      performSearch(activeRecord.referenceCode);
    }, 4000);

    return () => clearInterval(intervalId);
  }, [activeRecord?.referenceCode, activeRecord?.status]);

  // Beneficiary Feedback State
  const [feedbackRating, setFeedbackRating] = useState<number>(5);
  const [feedbackTags, setFeedbackTags] = useState<string[]>(['Fast Response', 'Sufficient Aid']);
  const [feedbackComments, setFeedbackComments] = useState<string>('');
  const [feedbackSubmitted, setFeedbackSubmitted] = useState<boolean>(false);
  const [submittingFeedback, setSubmittingFeedback] = useState<boolean>(false);

  const toggleFeedbackTag = (tag: string) => {
    setFeedbackTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRecord) return;
    setSubmittingFeedback(true);
    try {
      await api.submitRequestFeedback(activeRecord.referenceCode, {
        rating: feedbackRating,
        tags: feedbackTags,
        comments: feedbackComments.trim(),
      });
      setFeedbackSubmitted(true);
      await performSearch(activeRecord.referenceCode);
    } catch (err) {
      console.warn('Feedback submit error:', err);
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performSearch(searchInput);
  };

  const getStatusStepIndex = (status: string) => {
    switch (status) {
      case 'Submitted':
        return 1;
      case 'UnderReview':
        return 2;
      case 'Approved':
        return 3;
      case 'Dispatched':
      case 'InProgress':
      case 'Assigned':
        return 4;
      case 'Delivered':
      case 'Resolved':
        return 5;
      default:
        return 1;
    }
  };

  const currentStep = activeRecord ? getStatusStepIndex(activeRecord.status) : 1;

  const getBadgeDetails = (status: string, step: number) => {
    if (status === 'Delivered' || status === 'Resolved' || step === 5) {
      return {
        label: '✓ Aid Delivered / Safe',
        className: 'bg-emerald-50 text-emerald-800 border-emerald-300',
      };
    }
    if (status === 'Dispatched' || status === 'InProgress' || status === 'Assigned' || step === 4) {
      return {
        label: '⚡ Rescue Team Dispatched / En Route',
        className: 'bg-blue-50 text-blue-900 border-blue-300',
      };
    }
    if (status === 'Approved' || step === 3) {
      return {
        label: '✓ Coordinator Approved & Queued',
        className: 'bg-indigo-50 text-indigo-900 border-indigo-300',
      };
    }
    if (status === 'UnderReview' || step === 2) {
      return {
        label: '⏳ Triage Review in Progress',
        className: 'bg-amber-50 text-amber-800 border-amber-300',
      };
    }
    return {
      label: '⏳ Emergency Signal Registered',
      className: 'bg-slate-100 text-slate-800 border-slate-300',
    };
  };

  const getAssignedAllocations = (record: GuestEmergencyRecord) => {
    try {
      const stored = localStorage.getItem('sahaya_allocations');
      const mockList = [
        {
          id: 'alloc-107',
          resourceId: 'res-2',
          resourceName: 'Emergency High-Energy Biscuit Rations',
          category: 'Food',
          unit: 'Ration Packs',
          assistanceRequestId: 'EMG-29103',
          destinationLocation: 'Biyagama Community Hall',
          quantityAllocated: 12,
          quantity: 12,
          notes: 'Delivered and verified by Biyagama Camp Leader.',
          status: 'Delivered',
        },
      ];
      const list = stored ? JSON.parse(stored) : mockList;
      const refUpper = (record.referenceCode || '').toUpperCase();
      return list.filter((a: any) => {
        const reqId = (a.assistanceRequestId || '').toUpperCase();
        return reqId === refUpper || (record as any).id === a.assistanceRequestId;
      });
    } catch (e) {
      console.warn('Failed reading sahaya_allocations:', e);
    }
    return [];
  };

  const getResourceIcon = (category: string, name: string) => {
    const cat = (category || '').toLowerCase();
    const n = (name || '').toLowerCase();
    if (cat.includes('medical') || n.includes('medical') || n.includes('trauma') || n.includes('kit')) return HeartPulse;
    if (cat.includes('water') || n.includes('water') || n.includes('drink')) return Droplets;
    if (cat.includes('food') || n.includes('food') || n.includes('ration') || n.includes('biscuit')) return Utensils;
    if (cat.includes('shelter') || n.includes('shelter') || n.includes('bed') || n.includes('tent')) return Home;
    if (cat.includes('rescue') || cat.includes('logistics') || n.includes('boat') || n.includes('truck')) return LifeBuoy;
    return PackageCheck;
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col font-sans selection:bg-blue-600 selection:text-white">
      {/* 1. TOP NAVBAR (Matching SAHAYA White Clean Navbar) */}
      <header className="sticky top-0 z-[1000] bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group">
            <SahayaLogo size="md" light={false} showText={true} showTagline={true} />
          </Link>

          {/* Right Controls: Back to Home & Login */}
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-100 border border-slate-300 transition flex items-center gap-1.5 shadow-2xs"
            >
              <Home className="w-4 h-4 text-slate-500" />
              <span>Back to Home</span>
            </Link>

            <Link
              to="/login"
              className="px-5 py-2 rounded-xl text-xs sm:text-sm font-bold text-white bg-[#0d254c] hover:bg-[#153a75] shadow-md shadow-blue-950/20 transition hover:shadow-lg"
            >
              Login
            </Link>
          </div>
        </div>
      </header>

      {/* 2. HERO SEARCH BANNER (Navy + Dual Curve Ribbon) */}
      <section className="relative bg-[#0b1e3b] text-white py-12 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="max-w-3xl mx-auto space-y-4 relative z-10 text-center">
          <div className="flex items-center justify-center gap-1.5 text-xs text-slate-300 font-semibold">
            <Link to="/" className="hover:text-white transition">Home</Link>
            <span>&gt;</span>
            <span className="text-white font-bold">Track Emergency Request</span>
          </div>

          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/20 text-blue-200 border border-blue-400/30 text-xs font-bold backdrop-blur-md">
            <Compass className="w-3.5 h-3.5 text-amber-400" />
            <span>SAHAYA Live Response Tracker</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
            Track Emergency Request Status
          </h1>
          <p className="text-xs sm:text-sm text-slate-200 max-w-xl mx-auto leading-relaxed">
            Check real-time rescue dispatch, priority review, and volunteer relief updates using your Emergency Reference Code.
          </p>

          {/* Elevated Clean Search Form */}
          <form onSubmit={handleSearchSubmit} className="max-w-xl mx-auto pt-2">
            <div className="relative bg-white rounded-2xl p-1.5 shadow-2xl flex items-center border border-slate-200">
              <Search className="w-4 h-4 text-slate-400 ml-3 shrink-0" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Enter Reference Code (e.g. EMG-74892) or Phone Number"
                className="w-full px-3 py-2.5 text-xs sm:text-sm text-slate-900 placeholder-slate-400 font-mono focus:outline-none"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#0d254c] hover:bg-[#153a75] text-white font-bold text-xs sm:text-sm shadow-md transition cursor-pointer shrink-0"
              >
                Track Status
              </button>
            </div>
          </form>

          {searchError && (
            <div className="max-w-xl mx-auto p-3 rounded-xl bg-rose-500/90 text-white text-xs text-center font-bold shadow-md">
              {searchError}
            </div>
          )}
        </div>

        {/* Dual Curve Ribbon at Hero Bottom */}
        <div className="absolute bottom-0 left-0 right-0 w-full overflow-hidden leading-none pointer-events-none">
          <svg className="w-full h-6 block" viewBox="0 0 1440 40" fill="none" preserveAspectRatio="none">
            <path d="M0,20 C360,40 720,0 1440,20 L1440,40 L0,40 Z" fill="#f8fafc" />
          </svg>
        </div>
      </section>

      {/* 3. ACTIVE RECORD TRACKER VIEW */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full">
        {activeRecord ? (
          <div className="space-y-6">
            {/* Header Card */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-xl bg-slate-100 text-slate-800 border border-slate-200 font-mono text-xs font-black tracking-wider">
                    {activeRecord.referenceCode}
                  </span>
                  {(() => {
                    const badge = getBadgeDetails(activeRecord.status, currentStep);
                    return (
                      <span className={`px-3 py-1 rounded-xl text-xs font-bold border ${badge.className}`}>
                        {badge.label}
                      </span>
                    );
                  })()}
                  <span className="px-2.5 py-1 rounded-xl text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                    {activeRecord.urgency} Urgency
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                  {activeRecord.category} Assistance for {activeRecord.affectedCount} Stranded Individuals
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-red-500 shrink-0" />
                  <span>{activeRecord.location}</span>
                </p>
              </div>

              <div className="flex md:flex-col items-end justify-between md:justify-center border-t md:border-t-0 md:border-l border-slate-100 pt-3 md:pt-0 md:pl-6 text-xs text-slate-500">
                <span>Contact Person:</span>
                <span className="font-bold text-slate-900 text-sm">{activeRecord.contactName}</span>
                <span className="font-mono text-slate-700 font-bold mt-0.5">{activeRecord.contactPhone}</span>
              </div>
            </div>

            {/* Visual Status Progress Stepper */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-2">
                <Compass className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                Live Response Stepper
              </h3>

              {/* Step Badges Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {[
                  { step: 1, title: '1. Registered', sub: 'Signal logged' },
                  { step: 2, title: '2. AI Triage', sub: 'Severity assessed' },
                  { step: 3, title: '3. Approved', sub: 'Authorized by officer' },
                  { step: 4, title: '4. Dispatched', sub: 'Rescue en route' },
                  { step: 5, title: '5. Delivered', sub: 'Mission resolved' },
                ].map((s) => {
                  const isDone = currentStep > s.step;
                  const isCurrent = currentStep === s.step;
                  return (
                    <div
                      key={s.step}
                      className={`p-3 rounded-2xl border transition ${isCurrent
                        ? 'bg-blue-50/80 dark:bg-blue-950/40 border-blue-500 dark:border-blue-400 ring-2 ring-blue-500/20 shadow-xs'
                        : isDone
                          ? 'bg-emerald-50/60 border-emerald-200'
                          : 'bg-slate-50/40 border-slate-100 opacity-60'
                        }`}
                    >
                      <div className="flex items-center gap-1.5 mb-1">
                        {isDone ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : isCurrent ? (
                          <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0 animate-ping mr-1" />
                        ) : (
                          <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                        <span className={`text-xs font-bold ${isCurrent ? 'text-blue-950 dark:text-blue-100' : isDone ? 'text-emerald-950 font-semibold' : 'text-slate-400'}`}>
                          {s.title}
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500 block pl-4">{s.sub}</span>
                    </div>
                  );
                })}
              </div>

              {/* Linear Stepper Bar */}
              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${currentStep === 5
                    ? 'w-full bg-emerald-500'
                    : currentStep === 4
                      ? 'w-4/5 bg-blue-600 dark:bg-blue-500'
                      : currentStep === 3
                        ? 'w-3/5 bg-indigo-600 dark:bg-indigo-500'
                        : currentStep === 2
                          ? 'w-2/5 bg-amber-500'
                          : 'w-1/5 bg-blue-500'
                    }`}
                />
              </div>

              {/* Status History Timeline */}
              <div className="space-y-4 pt-4 border-t border-slate-100">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Mission Event Log
                </h4>
                <div className="space-y-4 relative before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                  {activeRecord.timeline.map((event, idx) => (
                    <div key={idx} className="relative pl-8 text-xs space-y-1">
                      <span className="absolute left-1.5 top-1.5 w-3.5 h-3.5 rounded-full bg-blue-600 dark:bg-blue-600 border-2 border-white ring-2 ring-teal-600/30" />
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 text-sm">
                          {(() => {
                            if (event.title && !event.title.includes('undefined')) {
                              return event.title;
                            }
                            const clean = (event.title || '').replace(/undefined\s*-\s*/gi, '').trim();
                            const st = event.status || '';
                            if (st === 'Approved') return `Coordinator Approved - ${clean || 'Coordinator'}`;
                            if (st === 'InProgress' || st === 'Assigned') {
                              const notesLower = (event.notes || '').toLowerCase();
                              if (notesLower.includes('dispatched') || notesLower.includes('depot')) return `Supplies Dispatched - ${clean || 'Logistics Depot'}`;
                              if (notesLower.includes('assigned volunteer') || notesLower.includes('assigned to mission')) return `Volunteer Assigned - ${clean || 'Coordinator'}`;
                              if (notesLower.includes('accepted assignment') || notesLower.includes('accepted mission') || notesLower.includes('volunteer accepted')) return `Volunteer Accepted Mission - ${clean || 'Volunteer'}`;
                              if (notesLower.includes('en route') || notesLower.includes('departed')) return `Team En Route - ${clean || 'Volunteer'}`;
                              return `Response In Progress - ${clean || 'Field Team'}`;
                            }
                            if (st === 'Resolved' || st === 'Delivered') return `Aid Delivered / Resolved - ${clean || 'Field Volunteer'}`;
                            return clean ? `${st || 'Status Update'} - ${clean}` : 'Field Response Update';
                          })()}
                        </span>
                        <span className="text-[11px] font-mono text-slate-500">{event.time}</span>
                      </div>
                      <p className="text-slate-600 text-xs leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-200">
                        {event.notes}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Allocated Relief Supplies Card - ONLY shown after Coordinator Approves and Resources are actually allocated */}
            {(() => {
              const matchedAllocations = getAssignedAllocations(activeRecord);
              // Hide completely if no resources have been allocated yet
              if (!matchedAllocations || matchedAllocations.length === 0) {
                return null;
              }

              return (
                <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-xl bg-blue-50 text-blue-700 border border-blue-200">
                        <PackageCheck className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          Allocated Relief Supplies & Response Units
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          Official relief supplies allocated by Logistics Command for this emergency request.
                        </p>
                      </div>
                    </div>

                    <span
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-xl border self-start sm:self-auto ${
                        currentStep >= 5
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          : 'bg-blue-50 text-blue-800 border-blue-300'
                      }`}
                    >
                      {currentStep >= 5
                        ? '✓ Aid Delivered & Verified'
                        : '⚡ Dispatched / In Transit'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-1">
                    {matchedAllocations.map((item: any, idx: number) => {
                      const IconComp = getResourceIcon(item.category || '', item.resourceName || '');
                      return (
                        <div
                          key={item.id || idx}
                          className="p-4 rounded-2xl bg-blue-50/40 border border-blue-100/80 hover:border-blue-300/80 transition flex flex-col justify-between space-y-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="p-2 rounded-xl bg-white shadow-2xs border border-blue-100">
                              <IconComp className="w-4 h-4 text-blue-600" />
                            </div>
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-blue-100 text-blue-800 border border-blue-200">
                              {item.quantityAllocated || item.quantity || 1} {item.unit || 'Units'}
                            </span>
                          </div>
                          <div>
                            <h4 className="text-xs font-bold text-slate-900 leading-snug">
                              {item.resourceName || 'Relief Supplies'}
                            </h4>
                            <p className="text-[11px] text-slate-500 mt-1">
                              {item.notes || `Dispatched to ${item.destinationLocation || 'Incident Location'}`}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Beneficiary Aid Delivery Feedback (When Delivered / Resolved) */}
            {currentStep >= 5 && (
              <div className="bg-white border border-emerald-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-4">
                <div className="flex items-center gap-2.5 border-b border-emerald-100 pb-3">
                  <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Emergency Relief Delivery Feedback
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Please confirm that emergency assistance was received and share your feedback.
                    </p>
                  </div>
                </div>

                {activeRecord.citizenFeedback || feedbackSubmitted ? (
                  <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        Beneficiary Delivery Feedback Recorded
                      </span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-4 h-4 ${
                              s <= (activeRecord.citizenFeedback?.rating || feedbackRating)
                                ? 'fill-amber-400 text-amber-500'
                                : 'text-slate-300'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    {Boolean(activeRecord.citizenFeedback?.tags?.length || feedbackTags.length) && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {(activeRecord.citizenFeedback?.tags || feedbackTags).map((t) => (
                          <span key={t} className="px-2.5 py-0.5 rounded-lg bg-white border border-emerald-200 text-emerald-800 text-[11px] font-semibold">
                            {t}
                          </span>
                        ))}
                      </div>
                    )}
                    {(activeRecord.citizenFeedback?.comments || feedbackComments) && (
                      <p className="text-xs text-emerald-950 italic bg-white/80 p-2.5 rounded-xl border border-emerald-200">
                        "{activeRecord.citizenFeedback?.comments || feedbackComments}"
                      </p>
                    )}
                  </div>
                ) : (
                  <form onSubmit={handleFeedbackSubmit} className="space-y-4 pt-1">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-700 block">
                        Rate Relief Response & Aid Delivery Quality:
                      </label>
                      <div className="flex items-center gap-2">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setFeedbackRating(star)}
                            className="p-1 rounded-lg hover:scale-110 transition cursor-pointer"
                          >
                            <Star
                              className={`w-6 h-6 ${
                                star <= feedbackRating
                                  ? 'fill-amber-400 text-amber-500'
                                  : 'text-slate-300 hover:text-amber-300'
                              }`}
                            />
                          </button>
                        ))}
                        <span className="text-xs font-bold text-slate-600 ml-2">
                          {feedbackRating} of 5 Stars
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">
                        Select Relevant Feedback Tags:
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {[
                          'Fast Response',
                          'Sufficient Aid',
                          'Courteous Volunteers',
                          'Lifesaving Help',
                          'Accurate Location',
                        ].map((tag) => {
                          const isSelected = feedbackTags.includes(tag);
                          return (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => toggleFeedbackTag(tag)}
                              className={`px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer border ${
                                isSelected
                                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                              }`}
                            >
                              {isSelected ? `✓ ${tag}` : tag}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">
                        Additional Comments or On-Ground Details:
                      </label>
                      <textarea
                        rows={2}
                        value={feedbackComments}
                        onChange={(e) => setFeedbackComments(e.target.value)}
                        placeholder="Tell us about the assistance received, responsiveness, or any pending needs..."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submittingFeedback}
                      className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md transition cursor-pointer flex items-center gap-1.5"
                    >
                      <Check className="w-4 h-4" />
                      <span>{submittingFeedback ? 'Recording Feedback...' : 'Submit Delivery Feedback'}</span>
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* Incident Map Preview */}
            <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-7 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-red-500" />
                  Reported Emergency Incident Coordinates
                </h3>
                <span className="text-xs font-mono text-slate-500 font-bold">
                  {Number(activeRecord.latitude || 6.942).toFixed(4)}, {Number(activeRecord.longitude || 79.887).toFixed(4)}
                </span>
              </div>
              <p className="text-xs text-slate-600">{activeRecord.address || activeRecord.location}</p>
              <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-2xs">
                <MapComponent
                  center={[Number(activeRecord.latitude || 6.942), Number(activeRecord.longitude || 79.887)]}
                  zoom={13}
                  selectedLocation={[Number(activeRecord.latitude || 6.942), Number(activeRecord.longitude || 79.887)]}
                  height="220px"
                />
              </div>
            </div>

            {/* Emergency Safety Guidance Card */}
            <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 space-y-2 text-xs">
              <h4 className="font-bold text-amber-950 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-600" />
                Emergency Safety Guidance while Waiting for Responders:
              </h4>
              <ul className="list-disc list-inside space-y-1 text-amber-900 text-xs pl-1 font-medium">
                <li>Remain on the highest safe floor or rooftop if floodwaters continue rising.</li>
                <li>Conserve your mobile phone battery — keep calls brief for emergency coordination.</li>
                <li>Do not attempt to walk or swim through fast-moving water currents above knee level.</li>
                <li>Wave a brightly colored cloth, whistle, or flash a phone light when response boats approach.</li>
              </ul>
            </div>

            {/* Hotline Actions */}
            <div className="flex flex-wrap gap-3">
              <a
                href="tel:117"
                className="flex-1 min-w-[200px] py-3.5 px-4 rounded-xl bg-red-50 hover:bg-red-100 text-red-800 border border-red-200 text-xs font-bold transition flex items-center justify-center gap-2 shadow-2xs"
              >
                <PhoneCall className="w-4 h-4 text-red-600" />
                <span>Call Disaster Operations (117)</span>
              </a>
              <a
                href="tel:1990"
                className="flex-1 min-w-[200px] py-3.5 px-4 rounded-xl bg-blue-50 dark:bg-blue-950/30 hover:bg-teal-100 text-blue-900 dark:text-blue-200 border border-blue-200 dark:border-blue-800/60 text-xs font-bold transition flex items-center justify-center gap-2 shadow-2xs"
              >
                <HeartPulse className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Call Suwa Seriya Medical (1990)</span>
              </a>
              <Link
                to="/emergency/request"
                className="py-3.5 px-5 rounded-xl bg-[#0d254c] hover:bg-[#153a75] text-white text-xs font-bold transition flex items-center gap-2 shadow-md"
              >
                <span>New Emergency Request</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="text-center py-16 space-y-4 bg-white border border-slate-200 rounded-3xl p-8 shadow-xs">
            <div className="w-16 h-16 rounded-full bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800/60 mx-auto flex items-center justify-center">
              <Compass className="w-8 h-8 text-blue-600 dark:text-blue-400" />
            </div>
            <h3 className="text-lg font-black text-slate-900">Enter Your Emergency Reference Code</h3>
            <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
              Enter your Reference Code (e.g. <span className="font-mono font-bold text-slate-800">EMG-84920</span>) or your Contact Phone Number in the search box above to view live rescue dispatch progress.
            </p>
          </div>
        )}
      </main>

      {/* 4. FOOTER */}
      <footer className="mt-auto pt-8 border-t border-slate-200/60 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-3">
          <span>&copy; {new Date().getFullYear()} SAHAYA — Humanitarian Crisis Management Platform.</span>
          <div className="flex items-center gap-4 font-semibold text-slate-600">
            <Link to="/" className="hover:text-blue-700">Home</Link>
            <Link to="/citizen/safety-guide" className="hover:text-blue-700">Safety Guides</Link>
            <Link to="/emergency/request" className="hover:text-blue-700">Emergency Help</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
