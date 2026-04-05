import { useNavigate } from "react-router-dom";
import {
  Plus,
  LogOut,
  AlertCircle,
  ArrowRight,
  Eye,
  X,
  MapPin,
  FileText,
  Calendar,
  Info,
  User,
  Camera,
  ChevronDown,
  MessageSquare,
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import axios from "axios";

const API_BASE_URL = "http://localhost:1337";

const DashboardSiswa = () => {
  const navigate = useNavigate();
  const [time, setTime] = useState(new Date());
  const [allAspirasiRaw, setAllAspirasiRaw] = useState([]);
  const [filteredAspirasi, setFilteredAspirasi] = useState([]);
  const [activeStatus, setActiveStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [siswaData, setSiswaData] = useState(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileForm, setProfileForm] = useState({ nama: "" });
  const [profilePhotoFile, setProfilePhotoFile] = useState(null);
  const [profilePhotoPreview, setProfilePhotoPreview] = useState("");
  const accountMenuRef = useRef(null);

  const [stats, setStats] = useState([
    {
      label: "Pending",
      count: 0,
      color: "bg-black",
      gifUrl: "/icons/pending.png",
      bgPattern: "bg-white",
      status: "pending",
      description: "Menunggu Review",
    },
    {
      label: "Proses",
      count: 0,
      color: "bg-gray-900",
      gifUrl: "/icons/proses.png",
      bgPattern: "bg-white",
      status: "proses",
      description: "Sedang Ditangani",
    },
    {
      label: "Selesai",
      count: 0,
      color: "bg-gray-500",
      gifUrl: "/icons/selesai.png",
      bgPattern: "bg-white",
      status: "selesai",
      description: "Telah Terselesaikan",
    },
  ]);

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const normalizeSiswa = (raw) => {
    const attrs = raw?.attributes || raw || {};
    return {
      id: raw?.id || attrs?.id || null,
      documentId: raw?.documentId || attrs?.documentId || null,
      nis: attrs?.nis || "",
      kelas: attrs?.kelas || "",
      nama: attrs?.nama || "",
      foto_profile: attrs?.foto_profile || null,
      createdAt: attrs?.createdAt,
      updatedAt: attrs?.updatedAt,
    };
  };

  const getSiswaIdentifier = () => siswaData?.documentId || siswaData?.id || null;

  const getProfileImageUrl = (foto) => {
    const media =
      foto?.data?.attributes ||
      foto?.data ||
      foto?.attributes ||
      foto ||
      null;
    const rawUrl = media?.url;

    if (!rawUrl) return "";
    return rawUrl.startsWith("http") ? rawUrl : `${API_BASE_URL}${rawUrl}`;
  };

  const getMediaUrl = (mediaField) => {
    const mediaData = mediaField?.data || mediaField || null;
    const normalizedMedia = Array.isArray(mediaData) ? mediaData[0] : mediaData;
    const rawUrl = mediaData?.url || mediaData?.attributes?.url || "";

    if (!rawUrl && normalizedMedia) {
      const normalizedUrl =
        normalizedMedia?.url || normalizedMedia?.attributes?.url || "";
      if (normalizedUrl) {
        return normalizedUrl.startsWith("http")
          ? normalizedUrl
          : `${API_BASE_URL}${normalizedUrl}`;
      }
    }

    if (!rawUrl) return "";
    return rawUrl.startsWith("http") ? rawUrl : `${API_BASE_URL}${rawUrl}`;
  };

  const getDisplayName = () => {
    return siswaData?.nama?.trim() || "Siswa";
  };

  useEffect(() => {
    // Ambil data siswa dari localStorage
    const storedSiswaData = localStorage.getItem("siswaData");
    if (storedSiswaData) {
      const parsedData = normalizeSiswa(JSON.parse(storedSiswaData));
      setSiswaData(parsedData);
      console.log("Data siswa yang login:", parsedData);
    }

    fetchAspirasiData();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(event.target)
      ) {
        setAccountMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!profileModalOpen) {
      setProfilePhotoFile(null);
      setProfilePhotoPreview("");
      return;
    }

    setProfileForm({ nama: getDisplayName() });
    setProfilePhotoPreview(getProfileImageUrl(siswaData?.foto_profile));
  }, [profileModalOpen]);

  const refreshSiswaData = async () => {
    try {
      const siswaIdentifier = getSiswaIdentifier();
      const nis = siswaData?.nis;
      const token = localStorage.getItem("token");
      if (!token) return;

      let latest = null;
      if (siswaIdentifier) {
        try {
          const response = await axios.get(
            `${API_BASE_URL}/api/siswas/${siswaIdentifier}?populate=foto_profile`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            },
          );
          latest = normalizeSiswa(response.data?.data);
        } catch (error) {
          console.warn("Find siswa by identifier gagal, coba by NIS.", error);
        }
      }

      if (!latest && nis) {
        const responseByNis = await axios.get(`${API_BASE_URL}/api/siswas`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          params: {
            "filters[nis][$eq]": nis,
            populate: "foto_profile",
            "pagination[pageSize]": 1,
          },
        });
        const fromList = responseByNis.data?.data?.[0];
        if (fromList) {
          latest = normalizeSiswa(fromList);
        }
      }

      if (!latest) return;
      setSiswaData(latest);
      localStorage.setItem("siswaData", JSON.stringify(latest));
    } catch (error) {
      console.error("Gagal refresh data siswa:", error);
    }
  };

  useEffect(() => {
    if (siswaData?.id || siswaData?.documentId) {
      refreshSiswaData();
    }
  }, [siswaData?.id, siswaData?.documentId]);

  const fetchAspirasiData = async () => {
    try {
      setLoading(true);

      // Ambil NIS siswa yang login
      const storedSiswaData = localStorage.getItem("siswaData");
      const siswaLogin = storedSiswaData
        ? normalizeSiswa(JSON.parse(storedSiswaData))
        : null;
      const nisLogin = siswaLogin?.nis;

      // Fetch semua aspirasi
      const response = await axios.get(
        "http://localhost:1337/api/input-aspirasis?populate=*",
      );
      const allData = response.data.data || [];

      console.log("📊 Data dari API:", allData);
      console.log("🔑 NIS Login:", nisLogin);

      // Filter hanya aspirasi dari siswa yang login
      const myAspirasi = allData.filter((asp) => {
        const item = asp.attributes || asp;
        const aspNis = item.nis;
        return aspNis === nisLogin;
      });

      console.log("📝 Aspirasi saya:", myAspirasi);
      setAllAspirasiRaw(myAspirasi);

      const countByStatus = (target) => {
        return myAspirasi.filter((asp) => {
          const item = asp.attributes || asp;
          const statusVal = item.status_aspirasi || item.status;
          return statusVal?.toLowerCase() === target.toLowerCase();
        }).length;
      };

      setStats((prev) =>
        prev.map((s) => ({
          ...s,
          count: countByStatus(s.status),
        })),
      );
    } catch (error) {
      console.error("Fetch error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterStatus = (status) => {
    if (activeStatus === status) {
      setActiveStatus(null);
      setFilteredAspirasi([]);
    } else {
      setActiveStatus(status);
      const filtered = allAspirasiRaw.filter((asp) => {
        const item = asp.attributes || asp;
        const statusVal = item.status_aspirasi || item.status;
        return statusVal?.toLowerCase() === status.toLowerCase();
      });

      // Urutkan dari tanggal terbaru ke terlama
      const sortedFiltered = filtered.sort((a, b) => {
        const dateA = new Date((a.attributes || a).createdAt);
        const dateB = new Date((b.attributes || b).createdAt);
        return dateB - dateA; // descending order (terbaru dulu)
      });

      setFilteredAspirasi(sortedFiltered);
    }
  };

  const handleViewDetail = (aspirasi) => {
    setSelectedDetail(aspirasi);
  };

  const closeDetail = () => {
    setSelectedDetail(null);
  };

  const formatDate = (dateString) => {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusBadge = (status) => {
    const statusLower = status?.toLowerCase();
    if (statusLower === "pending") {
      return "bg-amber-100 text-amber-700 border-amber-300";
    } else if (statusLower === "proses") {
      return "bg-blue-100 text-blue-700 border-blue-300";
    } else if (statusLower === "selesai") {
      return "bg-green-100 text-green-700 border-green-300";
    }
    return "bg-gray-100 text-gray-700 border-gray-300";
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("siswaData");
    localStorage.removeItem("userType");
    navigate("/");
  };

  const openProfileModal = () => {
    setProfileModalOpen(true);
    setAccountMenuOpen(false);
  };

  const handleProfilePhotoChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setProfilePhotoFile(file);
    setProfilePhotoPreview(URL.createObjectURL(file));
  };

  const handleSaveProfile = async () => {
    try {
      setProfileSaving(true);

      let siswaIdentifier = getSiswaIdentifier();
      const nis = siswaData?.nis;
      const token = localStorage.getItem("token");
      if (!token) {
        alert("Data siswa atau token tidak ditemukan. Silakan login ulang.");
        return;
      }

      if (!siswaIdentifier && nis) {
        const responseByNis = await axios.get(`${API_BASE_URL}/api/siswas`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          params: {
            "filters[nis][$eq]": nis,
            "pagination[pageSize]": 1,
          },
        });

        const target = responseByNis.data?.data?.[0];
        if (target) {
          const normalized = normalizeSiswa(target);
          siswaIdentifier = normalized.documentId || normalized.id;
          setSiswaData(normalized);
          localStorage.setItem("siswaData", JSON.stringify(normalized));
        }
      }

      if (!siswaIdentifier) {
        alert("Profil siswa tidak ditemukan. Silakan login ulang.");
        return;
      }

      const payload = {
        nama: profileForm.nama?.trim() || null,
      };

      if (profilePhotoFile) {
        const uploadFormData = new FormData();
        uploadFormData.append("files", profilePhotoFile);

        const uploadRes = await axios.post(
          `${API_BASE_URL}/api/upload`,
          uploadFormData,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "multipart/form-data",
            },
          },
        );

        const uploadedMediaId = uploadRes.data?.[0]?.id;
        if (uploadedMediaId) {
          payload.foto_profile = uploadedMediaId;
        }
      }

      await axios.put(
        `${API_BASE_URL}/api/siswas/${siswaIdentifier}`,
        { data: payload },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      await refreshSiswaData();
      setProfileModalOpen(false);
    } catch (error) {
      console.error("Gagal update profil siswa:", error);
      alert("Gagal menyimpan profil. Coba lagi.");
    } finally {
      setProfileSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-gradient-to-r from-black to-gray-800 text-white p-8 relative overflow-hidden">
        <div className="container mx-auto flex justify-between items-center relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-sm rounded-full border border-white/20 mb-2">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-xs font-medium">Sistem Online</span>
            </div>
            <h1
              className="text-5xl font-black"
              style={{ fontFamily: '"Bebas Neue", sans-serif' }}
            >
              DASHBOARD SISWA
            </h1>
            <p className="text-blue-200">
              {time.toLocaleDateString("id-ID", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>

            {/* Info Siswa yang Login */}
            {siswaData && (
              <div className="mt-4 inline-flex items-center gap-4 bg-white/10 backdrop-blur-sm px-6 py-3 rounded-xl border border-white/20">
                <div className="w-12 h-12 rounded-full border-2 border-white/40 overflow-hidden bg-white/20 flex items-center justify-center">
                  {getProfileImageUrl(siswaData?.foto_profile) ? (
                    <img
                      src={getProfileImageUrl(siswaData?.foto_profile)}
                      alt="Foto profil siswa"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User size={22} className="text-white/90" />
                  )}
                </div>
                <div className="min-w-[140px]">
                  <p className="text-xs text-blue-200">Nama</p>
                  <p className="font-bold leading-tight">{getDisplayName()}</p>
                </div>
                <div className="flex items-center gap-2">
                  <User size={16} className="text-blue-300" />
                  <span className="text-sm text-blue-200">NIS:</span>
                  <span className="font-bold">{siswaData?.nis}</span>
                </div>
                <div className="w-px h-4 bg-white/20"></div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-blue-200">Kelas:</span>
                  <span className="font-bold">{siswaData?.kelas}</span>
                </div>
              </div>
            )}
          </div>
          <div className="relative" ref={accountMenuRef}>
            <button
              onClick={() => setAccountMenuOpen((prev) => !prev)}
              className="flex items-center gap-2 px-5 py-3 rounded-2xl border border-white/50 hover:bg-white/15 text-white transition-all"
            >
              <User size={18} />
              <span className="font-semibold">Akun</span>
              <ChevronDown
                size={16}
                className={`transition-transform ${accountMenuOpen ? "rotate-180" : ""}`}
              />
            </button>

            {accountMenuOpen && (
              <div className="absolute right-0 mt-2 w-52 bg-white rounded-xl shadow-2xl border border-gray-200 z-30 overflow-hidden">
                <button
                  onClick={openProfileModal}
                  className="w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center gap-2 text-gray-700 font-medium"
                >
                  <User size={16} />
                  Profile
                </button>
                <button
                  onClick={handleLogout}
                  className="w-full text-left px-4 py-3 hover:bg-rose-50 flex items-center gap-2 text-rose-600 font-medium border-t border-gray-100"
                >
                  <LogOut size={16} />
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="container mx-auto px-6 py-10">
        {loading ? (
          <div className="text-center py-20">
            <div className="animate-spin h-12 w-12 border-4 border-blue-600 border-t-transparent rounded-full mx-auto"></div>
            <p className="mt-4 text-gray-600">Memuat data...</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
              {stats.map((item, idx) => {
                return (
                  <div
                    key={idx}
                    onClick={() => handleFilterStatus(item.status)}
                    className={`${item.bgPattern} rounded-3xl p-8 relative overflow-hidden group cursor-pointer transform hover:scale-105 transition-all duration-500 border-2 ${activeStatus === item.status ? "border-blue-500 shadow-2xl" : "border-gray-200"} hover:border-transparent`}
                  >
                    <div
                      className={`absolute inset-0 bg-gradient-to-br ${item.color} ${activeStatus === item.status ? "opacity-100" : "opacity-0 group-hover:opacity-100"} transition-opacity duration-500`}
                    ></div>

                    <div className="relative z-10">
                      <div className="flex justify-between items-start mb-6">
                        <div>
                          <p
                            className={`text-sm font-bold uppercase tracking-wider ${activeStatus === item.status ? "text-white/80" : "text-gray-600 group-hover:text-white/80"} mb-2 transition-colors`}
                          >
                            {item.label}
                          </p>
                          <h3
                            className={`text-6xl font-black ${activeStatus === item.status ? "text-white" : "text-gray-900 group-hover:text-white"} transition-colors`}
                            style={{
                              fontFamily: '"Space Grotesk", sans-serif',
                            }}
                          >
                            {item.count}
                          </h3>
                        </div>
                        <div
                          className={`${activeStatus === item.status ? "bg-white" : "bg-white/80 group-hover:bg-white"} p-4 rounded-2xl transition-colors shadow-lg`}
                        >
                          <img
                            src={item.gifUrl}
                            alt={item.label}
                            className="w-7 h-7 object-contain"
                          />
                        </div>
                      </div>
                      <p
                        className={`text-sm font-medium ${activeStatus === item.status ? "text-white/90" : "text-gray-600 group-hover:text-white/90"} transition-colors`}
                      >
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Filtered Aspirasi List */}
            {activeStatus && (
              <div className="bg-white rounded-3xl shadow-xl p-8 mb-10 animate-slideDown">
                <div className="flex justify-between items-center mb-6">
                  <h2
                    className="text-2xl font-black text-gray-900"
                    style={{ fontFamily: '"Space Grotesk", sans-serif' }}
                  >
                    Daftar Aspirasi - {activeStatus.toUpperCase()}
                  </h2>
                  <button
                    onClick={() => {
                      setActiveStatus(null);
                      setFilteredAspirasi([]);
                    }}
                    className="text-gray-500 hover:text-gray-700 font-semibold"
                  >
                    Tutup
                  </button>
                </div>

                {filteredAspirasi.length === 0 ? (
                  <div className="text-center py-12">
                    <AlertCircle
                      className="mx-auto text-gray-300 mb-4"
                      size={48}
                    />
                    <p className="text-gray-500 font-medium">
                      Tidak ada data untuk status ini
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredAspirasi.map((item) => {
                      const data = item.attributes || item;
                      return (
                        <div
                          key={item.id}
                          className="bg-gray-50 rounded-2xl p-6 border-2 border-gray-100 hover:border-black transition-all group"
                        >
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <div className="flex items-center gap-3 mb-3">
                                <span
                                  className={`px-3 py-1 rounded-full text-xs font-bold border ${getStatusBadge(data.status_aspirasi || data.status)}`}
                                >
                                  {data.status_aspirasi || data.status}
                                </span>
                                <span className="text-xs text-gray-500">
                                  #{item.id}
                                </span>
                              </div>

                              <div className="space-y-2">
                                <div className="flex items-start gap-2">
                                  <MapPin
                                    size={16}
                                    className="text-blue-600 mt-1 flex-shrink-0"
                                  />
                                  <p className="font-semibold text-gray-900">
                                    {data.lokasi || "Tidak disebutkan"}
                                  </p>
                                </div>
                                <div className="flex items-start gap-2">
                                  <FileText
                                    size={16}
                                    className="text-gray-400 mt-1 flex-shrink-0"
                                  />
                                  <p className="text-gray-600 text-sm line-clamp-2">
                                    {data.ket || "Tidak ada keterangan"}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2 text-xs text-gray-500">
                                  <Calendar size={14} />
                                  {formatDate(data.createdAt)}
                                </div>
                              </div>
                            </div>

                            <button
                              onClick={() => handleViewDetail(item)}
                              className="ml-4 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-xl flex items-center gap-2 transition-all transform group-hover:scale-105"
                            >
                              <Eye size={16} />
                              <span className="text-sm font-semibold">
                                Detail
                              </span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* CTA Section */}
            <div className="bg-gradient-to-br from-black to-gray-700 rounded-3xl p-12 text-center text-white shadow-2xl relative overflow-hidden">
              <div className="relative z-10 bg-white group-hover:bg-white my-5 w-20 h-20 rounded-2xl flex items-center mx-auto justify-center shadow-sm">
                <img
                  src="/icons/rocket.gif"
                  alt="Rocket"
                  className="w-12 h-12"
                />
              </div>

              <h2
                className="text-4xl font-black mb-4"
                style={{ fontFamily: '"Bebas Neue", sans-serif' }}
              >
                ADA KELUHAN BARU?
              </h2>
              <p className="text-white text-lg mb-8 max-w-2xl mx-auto leading-relaxed">
                Jangan ragu untuk menyampaikan aspirasi Anda. Setiap masukan
                sangat berharga untuk perbaikan bersama.
              </p>
              <button
                onClick={() => navigate("/buat-aspirasi")}
                className="bg-white text-black px-10 py-5 rounded-2xl font-bold text-lg flex items-center gap-3 hover:scale-105 transition-all shadow-2xl relative z-10 mx-auto"
                style={{ fontFamily: '"Space Grotesk", sans-serif' }}
              >
                <Plus size={24} /> Buat Laporan <ArrowRight size={20} />
              </button>
            </div>
          </>
        )}
      </div>

      {/* Detail Modal */}
      {selectedDetail && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn"
          onClick={closeDetail}
        >
          <div
            className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl animate-slideUp"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="sticky top-0 bg-gradient-to-br from-blue-600 to-indigo-700 text-white p-8 rounded-t-3xl">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-4">
                  <div className="p-4 bg-white/20 backdrop-blur-sm rounded-2xl">
                    <FileText size={32} />
                  </div>
                  <div>
                    <h2
                      className="text-3xl font-black"
                      style={{ fontFamily: '"Bebas Neue", sans-serif' }}
                    >
                      DETAIL ASPIRASI
                    </h2>
                    <p className="text-blue-200 text-sm mt-1">
                      ID Laporan: #{selectedDetail.id}
                    </p>
                  </div>
                </div>
                <button
                  onClick={closeDetail}
                  className="p-3 hover:bg-white/20 rounded-full transition-colors"
                >
                  <X size={24} />
                </button>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-8 space-y-6">
              {(() => {
                const item = selectedDetail.attributes || selectedDetail;
                const status = item.status_aspirasi || item.status || "pending";
                const fotoLaporanUrl =
                  getMediaUrl(item.foto_bukti) || getMediaUrl(item.foto);

                return (
                  <>
                    {/* Status Badge */}
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-gray-500 uppercase">
                        Status:
                      </span>
                      <span
                        className={`px-4 py-2 rounded-full text-sm font-bold border-2 ${getStatusBadge(status)}`}
                      >
                        {status}
                      </span>
                    </div>

                    {/* Info Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Lokasi */}
                      <div className="bg-blue-50 rounded-2xl p-6 border-2 border-blue-100">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="p-2 bg-blue-500 rounded-lg">
                            <MapPin size={20} className="text-white" />
                          </div>
                          <h3 className="font-bold text-gray-700 uppercase text-sm">
                            Lokasi Kejadian
                          </h3>
                        </div>
                        <p className="text-lg font-semibold text-gray-900">
                          {item.lokasi || "Tidak disebutkan"}
                        </p>
                      </div>

                      {/* Tanggal */}
                      <div className="bg-purple-50 rounded-2xl p-6 border-2 border-purple-100">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="p-2 bg-purple-500 rounded-lg">
                            <Calendar size={20} className="text-white" />
                          </div>
                          <h3 className="font-bold text-gray-700 uppercase text-sm">
                            Tanggal Laporan
                          </h3>
                        </div>
                        <p className="text-lg font-semibold text-gray-900">
                          {formatDate(item.createdAt)}
                        </p>
                      </div>

                      {/* NIS */}
                      <div className="bg-green-50 rounded-2xl p-6 border-2 border-green-100">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="p-2 bg-green-500 rounded-lg">
                            <User size={20} className="text-white" />
                          </div>
                          <h3 className="font-bold text-gray-700 uppercase text-sm">
                            NIS Pelapor
                          </h3>
                        </div>
                        <p className="text-lg font-semibold text-gray-900">
                          {item.nis || "-"}
                        </p>
                      </div>

                      {/* Kelas */}
                      <div className="bg-orange-50 rounded-2xl p-6 border-2 border-orange-100">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="p-2 bg-orange-500 rounded-lg">
                            <Info size={20} className="text-white" />
                          </div>
                          <h3 className="font-bold text-gray-700 uppercase text-sm">
                            Kelas
                          </h3>
                        </div>
                        <p className="text-lg font-semibold text-gray-900">
                          {item.kelas || "-"}
                        </p>
                      </div>
                    </div>

                    {/* Keterangan */}
                    <div className="bg-gray-50 rounded-2xl p-6 border-2 border-gray-200">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 bg-gray-600 rounded-lg">
                          <FileText size={20} className="text-white" />
                        </div>
                        <h3 className="font-bold text-gray-700 uppercase text-sm">
                          Keterangan Detail
                        </h3>
                      </div>
                      <p className="text-gray-800 leading-relaxed whitespace-pre-wrap">
                        {item.ket || "Tidak ada keterangan"}
                      </p>
                    </div>

                    {/* Foto Bukti Aspirasi jika ada */}
                    {fotoLaporanUrl && (
                      <div className="bg-indigo-50 rounded-2xl p-6 border-2 border-indigo-200">
                        <div className="flex items-center gap-3 mb-4">
                          <div className="p-2 bg-indigo-600 rounded-lg">
                            <FileText size={20} className="text-white" />
                          </div>
                          <h3 className="font-bold text-gray-700 uppercase text-sm">
                            Foto Bukti Aspirasi
                          </h3>
                        </div>
                        <img
                          src={fotoLaporanUrl}
                          alt="Foto bukti aspirasi"
                          className="w-full h-64 object-cover rounded-xl border-2 border-indigo-200"
                        />
                      </div>
                    )}

                    {/* Feedback jika ada */}
                    {item.feedback && (
                      <div className="bg-green-50 rounded-2xl p-6 border-2 border-green-200">
                        <div className="flex items-center gap-3 mb-4">
                          <div className="p-2 bg-green-600 rounded-lg">
                            <MessageSquare size={20} className="text-white" />
                          </div>
                          <h3 className="font-bold text-gray-700 uppercase text-sm">
                            Feedback Guru
                          </h3>
                        </div>
                        <p className="text-gray-800 leading-relaxed whitespace-pre-wrap">
                          {item.feedback}
                        </p>
                      </div>
                    )}

                    {/* Footer Actions */}
                    <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                      <button
                        onClick={closeDetail}
                        className="px-6 py-3 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-xl font-semibold transition-all"
                      >
                        Tutup
                      </button>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Profile Modal */}
      {profileModalOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fadeIn"
          onClick={() => setProfileModalOpen(false)}
        >
          <div
            className="bg-white rounded-3xl w-full max-w-lg shadow-2xl animate-slideUp"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h3
                className="text-2xl font-black text-gray-900"
                style={{ fontFamily: '"Space Grotesk", sans-serif' }}
              >
                Edit Profile Siswa
              </h3>
              <button
                onClick={() => setProfileModalOpen(false)}
                className="p-2 rounded-full hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-gray-200 bg-gray-100 flex items-center justify-center">
                  {profilePhotoPreview ? (
                    <img
                      src={profilePhotoPreview}
                      alt="Preview foto profil"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User size={28} className="text-gray-500" />
                  )}
                </div>
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 cursor-pointer font-medium transition-colors">
                  <Camera size={16} />
                  Pilih Foto
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleProfilePhotoChange}
                  />
                </label>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Nama
                </label>
                <input
                  type="text"
                  value={profileForm.nama}
                  onChange={(e) =>
                    setProfileForm((prev) => ({ ...prev, nama: e.target.value }))
                  }
                  placeholder="Masukkan nama siswa"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all"
                />
              </div>
            </div>

            <div className="px-6 pb-6 flex justify-end gap-3">
              <button
                onClick={() => setProfileModalOpen(false)}
                className="px-5 py-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold transition-colors"
              >
                Batal
              </button>
              <button
                onClick={handleSaveProfile}
                disabled={profileSaving}
                className="px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold transition-colors disabled:opacity-60"
              >
                {profileSaving ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Space+Grotesk:wght@400;700;900&display=swap');
        
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .animate-fadeIn {
          animation: fadeIn 0.3s ease-out;
        }
        
        .animate-slideUp {
          animation: slideUp 0.4s ease-out;
        }

        .animate-slideDown {
          animation: slideDown 0.4s ease-out;
        }
      `}</style>
    </div>
  );
};

export default DashboardSiswa;
