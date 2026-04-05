import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  MessageSquare,
  CheckCircle,
  RefreshCcw,
  Clock,
  LogOut,
  BookOpen,
  User,
  TrendingUp,
  AlertCircle,
  Eye,
  X,
  ChevronDown,
  Plus,
  UserPlus,
  FolderPlus,
  Image as ImageIcon,
  Trash2,
} from "lucide-react";
import { toast } from "react-hot-toast";

const API_BASE_URL = "http://localhost:1337";

const DashboardGuru = () => {
  const navigate = useNavigate();
  const [time, setTime] = useState(new Date());
  const [allAspirasiRaw, setAllAspirasiRaw] = useState([]);
  const [filteredAspirasi, setFilteredAspirasi] = useState([]);
  const [activeStatus, setActiveStatus] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [newStatus, setNewStatus] = useState("");
  const [filterMode, setFilterMode] = useState("all");
  const [filterDate, setFilterDate] = useState("");
  const [filterMonth, setFilterMonth] = useState("");
  const [proofPhotoFile, setProofPhotoFile] = useState(null);
  const [proofPhotoPreview, setProofPhotoPreview] = useState("");
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [detailLaporanFotoUrl, setDetailLaporanFotoUrl] = useState("");
  const [detailBuktiPerbaikanUrl, setDetailBuktiPerbaikanUrl] = useState("");
  const [, setGuruData] = useState(null);
  const [, setIsLoading] = useState(true);
  const [, setError] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  
  // State untuk modal kategori
  const [showKategoriModal, setShowKategoriModal] = useState(false);
  const [kategoriName, setKategoriName] = useState("");
  
  // State untuk modal siswa
  const [showSiswaModal, setShowSiswaModal] = useState(false);
  const [siswaData, setSiswaData] = useState({
    nis: "",
    kelas: "",
    email: "",
    password: ""
  });
  const [showDeleteSiswaModal, setShowDeleteSiswaModal] = useState(false);
  const [allSiswaForDelete, setAllSiswaForDelete] = useState([]);
  const [isLoadingSiswaDelete, setIsLoadingSiswaDelete] = useState(false);
  const [siswaDirectoryByNis, setSiswaDirectoryByNis] = useState({});
  const [siswaDirectoryByUsername, setSiswaDirectoryByUsername] = useState({});
  const [deletingAspirasiId, setDeletingAspirasiId] = useState(null);
  const [aspirasiDeleteCandidate, setAspirasiDeleteCandidate] = useState(null);
  const [siswaDeleteCandidate, setSiswaDeleteCandidate] = useState(null);
  const [deletingSiswaId, setDeletingSiswaId] = useState(null);

  const token = localStorage.getItem("token");
  const userType = localStorage.getItem("userType");

  const [stats, setStats] = useState([
    {
      label: "Pending",
      count: 0,
      color: "bg-white",
      gifUrl: "/icons/pending.png",
      bgPattern: "bg-white",
      status: "pending",
      description: "Menunggu Review",
    },
    {
      label: "Proses",
      count: 0,
      color: "bg-white",
      gifUrl: "/icons/proses.png",
      bgPattern: "bg-white",
      status: "proses",
      description: "Sedang Ditangani",
    },
    {
      label: "Selesai",
      count: 0,
      color: "bg-white",
      gifUrl: "/icons/selesai.png",
      bgPattern: "bg-white",
      status: "selesai",
      description: "Telah Terselesaikan",
    },
  ]);

  // Update time
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Proteksi route - hanya guru yang bisa akses
  useEffect(() => {
    if (userType !== "guru") {
      navigate("/");
      return;
    }

    // Load guru data
    const guru = localStorage.getItem("guru");
    if (guru) {
      setGuruData(JSON.parse(guru));
    }

    fetchData();
  }, [userType, navigate]);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      setError("");

      // PENTING: Fetch dengan populate foto aspirasi + data siswa (nama, kelas, foto profil)
      // Coba beberapa kemungkinan endpoint
      const possibleEndpoints = [
        `${API_BASE_URL}/api/input-aspirasis?publicationState=preview&populate[0]=foto_bukti&populate[1]=foto&populate[2]=foto_bukti_perbaikan&populate[siswa][populate][0]=foto_profile&populate[siswa][populate][1]=foto_profil`,
        `${API_BASE_URL}/api/input-aspirasi?publicationState=preview&populate[0]=foto_bukti&populate[1]=foto&populate[2]=foto_bukti_perbaikan&populate[siswa][populate][0]=foto_profile&populate[siswa][populate][1]=foto_profil`,
        `${API_BASE_URL}/api/aspirasis?publicationState=preview&populate[0]=foto_bukti&populate[1]=foto&populate[2]=foto_bukti_perbaikan&populate[siswa][populate][0]=foto_profile&populate[siswa][populate][1]=foto_profil`,
        `${API_BASE_URL}/api/input-aspirasis?publicationState=preview&populate=*`,
        `${API_BASE_URL}/api/input-aspirasi?publicationState=preview&populate=*`,
      ];

      let res;
      let workingEndpoint = "";

      for (const endpoint of possibleEndpoints) {
        try {
          console.log("Trying endpoint:", endpoint);
          res = await axios.get(endpoint, {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          });
          workingEndpoint = endpoint;
          console.log("✅ Working endpoint found:", endpoint);
          break;
        } catch (err) {
          console.log("❌ Failed endpoint:", endpoint, err.response?.status);
          continue;
        }
      }

      if (!res) {
        throw new Error("No working endpoint found");
      }

      // Simpan endpoint yang berhasil untuk digunakan di update
      localStorage.setItem(
        "aspirasi_endpoint",
        workingEndpoint.split("?")[0],
      );

      console.log("Data dari API:", res.data);

      const allData = res.data.data || [];
      setAllAspirasiRaw(allData);

      // Ambil directory siswa agar tampilan profil di daftar aspirasi sinkron
      // dengan data siswa terbaru (nama, kelas, foto profil).
      try {
        const siswaDirectoryEndpoints = [
          `${API_BASE_URL}/api/siswas?pagination[page]=1&pagination[pageSize]=500&populate=*`,
          `${API_BASE_URL}/api/siswas?pagination[page]=1&pagination[pageSize]=500&populate[0]=foto_profile&populate[1]=foto_profil`,
          `${API_BASE_URL}/api/siswas?pagination[page]=1&pagination[pageSize]=500`,
        ];

        let siswaRes = null;
        for (const endpoint of siswaDirectoryEndpoints) {
          try {
            siswaRes = await axios.get(endpoint, {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            });
            break;
          } catch (err) {
            continue;
          }
        }

        if (!siswaRes) {
          throw new Error("Gagal memuat directory siswa dari semua endpoint.");
        }

        const rows = siswaRes.data?.data || [];
        const byNis = {};
        const byUsername = {};

        for (const row of rows) {
          const attrs = row.attributes || row;
          const siswaRel = attrs || {};
          const nis = String(siswaRel.nis || "").trim();
          const kelas = String(siswaRel.kelas || "-").trim();
          const nama = String(
            siswaRel.nama || siswaRel.nama_siswa || "-",
          ).trim();

          const rawFoto =
            siswaRel.foto_profile?.data ||
            siswaRel.foto_profile ||
            siswaRel.foto_profil?.data ||
            siswaRel.foto_profil ||
            null;
          const rawFotoUrl = rawFoto?.url || rawFoto?.attributes?.url || "";
          const fotoProfilUrl = rawFotoUrl
            ? rawFotoUrl.startsWith("http")
              ? rawFotoUrl
              : `${API_BASE_URL}${rawFotoUrl}`
            : "";

          const userRel = siswaRel.user?.data || siswaRel.user || null;
          const username = String(userRel?.username || "").trim();

          const normalized = {
            nama: nama || "-",
            nis: nis || "-",
            kelas: kelas || "-",
            fotoProfilUrl,
          };

          if (nis) byNis[nis] = normalized;
          if (username) byUsername[username] = normalized;
        }

        setSiswaDirectoryByNis(byNis);
        setSiswaDirectoryByUsername(byUsername);
      } catch (dirErr) {
        console.warn("Gagal memuat directory siswa:", dirErr.response?.data || dirErr);
        setSiswaDirectoryByNis({});
        setSiswaDirectoryByUsername({});
      }

      // Count by status
      const countByStatus = (target) => {
        return allData.filter((asp) => {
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
    } catch (err) {
      console.error("Error fetching aspirasi:", err);
      setError("Gagal memuat data aspirasi. Pastikan Anda memiliki akses.");

      toast.error(
        "Gagal memuat data aspirasi. Pastikan API Strapi berjalan dan permissions sudah di-set ke public untuk collection Input-aspirasi.",
      );
    } finally {
      setIsLoading(false);
    }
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

  const resolveSiswaIdentity = (item) => {
    const relRaw = item?.siswa?.data || item?.siswa || null;
    const siswaRel = relRaw?.attributes || relRaw || {};

    let nama = String(
      siswaRel?.nama || siswaRel?.nama_siswa || item?.nama || "-",
    ).trim();
    let nis = String(siswaRel?.nis || item?.nis || "-").trim();
    let kelas = String(siswaRel?.kelas || item?.kelas || "-").trim();
    let fotoProfilUrl = getMediaUrl(
      siswaRel?.foto_profile || siswaRel?.foto_profil,
    );

    const userRel = siswaRel?.user?.data || siswaRel?.user || null;
    const username = String(userRel?.username || "").trim();
    const nisKey = String(nis || "").trim();
    const siswaFromDirectory =
      siswaDirectoryByNis[nisKey] ||
      siswaDirectoryByUsername[username] ||
      siswaDirectoryByUsername[nisKey] ||
      null;

    if (siswaFromDirectory) {
      nama = siswaFromDirectory.nama || nama;
      nis = siswaFromDirectory.nis || nis;
      kelas = siswaFromDirectory.kelas || kelas;
      fotoProfilUrl = siswaFromDirectory.fotoProfilUrl || fotoProfilUrl;
    }

    return {
      nama: nama || "-",
      nis: nis || "-",
      kelas: kelas || "-",
      fotoProfilUrl: fotoProfilUrl || "",
    };
  };

  const getMediaId = (mediaField) => {
    const mediaData = mediaField?.data || mediaField || null;
    const normalizedMedia = Array.isArray(mediaData) ? mediaData[0] : mediaData;
    return normalizedMedia?.id || null;
  };

  const hasMedia = (mediaField) => {
    return Boolean(getMediaUrl(mediaField) || getMediaId(mediaField));
  };

  const pickBestMedia = (primary, fallback) => {
    if (hasMedia(primary)) return primary;
    if (hasMedia(fallback)) return fallback;
    return null;
  };

  const resolveUploadFileUrlById = async (mediaId) => {
    if (!mediaId) return "";
    try {
      const res = await axios.get(`${API_BASE_URL}/api/upload/files/${mediaId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const raw = res.data?.url || "";
      if (!raw) return "";
      return raw.startsWith("http") ? raw : `${API_BASE_URL}${raw}`;
    } catch (err) {
      return "";
    }
  };

  const applyAspirasiFilters = (data, status) => {
    const filteredByStatus = data.filter((asp) => {
      const item = asp.attributes || asp;
      const statusVal = item.status_aspirasi || item.status;
      return statusVal?.toLowerCase() === status.toLowerCase();
    });

    const filteredByDate = filteredByStatus.filter((asp) => {
      const createdAt = (asp.attributes || asp).createdAt;
      if (!createdAt) return false;
      const dateObj = new Date(createdAt);

      if (filterMode === "date" && filterDate) {
        const target = new Date(filterDate);
        return (
          dateObj.getFullYear() === target.getFullYear() &&
          dateObj.getMonth() === target.getMonth() &&
          dateObj.getDate() === target.getDate()
        );
      }

      if (filterMode === "month" && filterMonth) {
        const [year, month] = filterMonth.split("-").map(Number);
        return (
          dateObj.getFullYear() === year &&
          dateObj.getMonth() + 1 === month
        );
      }

      return true;
    });

    return filteredByDate.sort((a, b) => {
      const dateA = new Date((a.attributes || a).createdAt);
      const dateB = new Date((b.attributes || b).createdAt);
      return dateB - dateA;
    });
  };

  const refreshFilteredAspirasi = (statusToUse = activeStatus) => {
    if (!statusToUse) return;
    setFilteredAspirasi(applyAspirasiFilters(allAspirasiRaw, statusToUse));
  };

  const handleFilterStatus = (status) => {
    if (activeStatus === status) {
      setActiveStatus(null);
      setFilteredAspirasi([]);
    } else {
      setActiveStatus(status);
      setFilteredAspirasi(applyAspirasiFilters(allAspirasiRaw, status));
    }
  };

  useEffect(() => {
    if (activeStatus) {
      refreshFilteredAspirasi(activeStatus);
    }
  }, [filterMode, filterDate, filterMonth, allAspirasiRaw]);

  // Fungsi untuk membuat kategori baru
  const handleCreateKategori = async () => {
    if (!kategoriName.trim()) {
      toast.error("Nama kategori tidak boleh kosong!");
      return;
    }

    const loadingToast = toast.loading("Membuat kategori...");
    
    try {
      await axios.post(
        "http://localhost:1337/api/kategoris",
        {
          data: {
            ket_kategori: kategoriName
          }
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      toast.success("Kategori berhasil dibuat!", { id: loadingToast });
      setKategoriName("");
      setShowKategoriModal(false);
    } catch (error) {
      console.error("Error creating kategori:", error);
      toast.error(
        error.response?.data?.error?.message || "Gagal membuat kategori!",
        { id: loadingToast }
      );
    }
  };

  // Fungsi untuk membuat akun siswa baru
  const handleCreateSiswa = async () => {
    const { nis, kelas, email, password } = siswaData;
    
    if (!nis.trim() || !kelas.trim() || !email.trim() || !password.trim()) {
      toast.error("Semua field harus diisi!");
      return;
    }

    // Validasi email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast.error("Format email tidak valid!");
      return;
    }

    // Validasi password minimal 6 karakter
    if (password.length < 6) {
      toast.error("Password minimal 6 karakter!");
      return;
    }

    const loadingToast = toast.loading("Membuat akun siswa...");
    
    try {
      // STEP 1: Buat data di collection Siswa terlebih dahulu
      const siswaRes = await axios.post(
        "http://localhost:1337/api/siswas", 
        {
          data: {
            nis: parseInt(nis),
            kelas: kelas,
          }
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );
      const newSiswaId = siswaRes.data.data.id;
      console.log("Data Siswa berhasil dibuat dengan ID:", newSiswaId);

      // STEP 2: Register User (Tanpa mengirim field 'siswa' di sini agar tidak error)
      const userRes = await axios.post(
        "http://localhost:1337/api/auth/local/register", 
        {
          username: nis,
          email: email,
          password: password,
        }
      );
      const newUserId = userRes.data.user.id;
      const newToken = userRes.data.jwt;

      // STEP 3: Hubungkan User ke Siswa menggunakan endpoint Update User
      await axios.put(
        `http://localhost:1337/api/users/${newUserId}`, 
        { siswa: newSiswaId },
        { headers: { Authorization: `Bearer ${newToken}` } }
      );

      toast.success("Akun siswa berhasil dibuat!", { id: loadingToast });
      setSiswaData({ nis: "", kelas: "", email: "", password: "" });
      setShowSiswaModal(false);
    } catch (error) {
      console.error("Error creating siswa:", error.response?.data);
      const errorMessage = error.response?.data?.error?.message || "Gagal membuat akun siswa! Pastikan NIS/Email belum terdaftar.";
      toast.error(errorMessage, { id: loadingToast });
    }
  };

  const handleUpdate = async (id) => {
    // Pastikan parameter 'id' yang diterima adalah ID asli database, bukan nomor urut
    if (!id) {
      toast.error("ID Aspirasi tidak valid!");
      return;
    }

    let loadingToast;
    try {
      if (!feedback.trim() && !proofPhotoFile) {
        toast.error("Isi feedback atau unggah foto bukti perbaikan.");
        return;
      }

      loadingToast = toast.loading("Sedang memproses...");

      let uploadedProofPhotoId = null;
      if (proofPhotoFile) {
        const uploadData = new FormData();
        uploadData.append("files", proofPhotoFile);

        const uploadRes = await axios.post(
          `${API_BASE_URL}/api/upload`,
          uploadData,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          },
        );
        uploadedProofPhotoId = uploadRes.data?.[0]?.id || null;
      }

    // Gunakan endpoint yang terbukti valid dari fetchData (fallback ke default Strapi v4)
    const baseEndpoint =
      localStorage.getItem("aspirasi_endpoint") ||
      "http://localhost:1337/api/input-aspirasis";
    const updateUrl = `${baseEndpoint}/${id}`;

    const baseData = {
      feedback: feedback,
      status_aspirasi: (newStatus || "proses").toLowerCase(),
    };

    const payloadCandidates = uploadedProofPhotoId
      ? [
          { data: { ...baseData, foto_bukti_perbaikan: uploadedProofPhotoId } },
          { data: { ...baseData, foto_bukti_perbaikan: [uploadedProofPhotoId] } },
          {
            data: {
              ...baseData,
              foto_bukti_perbaikan: { connect: [uploadedProofPhotoId] },
            },
          },
          { data: { ...baseData, foto_bukti: uploadedProofPhotoId } },
          { data: { ...baseData, foto_bukti: [uploadedProofPhotoId] } },
          {
            data: {
              ...baseData,
              foto_bukti: { connect: [uploadedProofPhotoId] },
            },
          },
        ]
      : [{ data: baseData }];

    let updateSuccess = false;
    let lastUpdateError = null;
    for (const payload of payloadCandidates) {
      try {
        await axios.put(updateUrl, payload, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
            "Content-Type": "application/json",
          },
        });
        updateSuccess = true;
        break;
      } catch (updateErr) {
        lastUpdateError = updateErr;
      }
    }

    if (!updateSuccess) {
      throw lastUpdateError || new Error("Update aspirasi gagal.");
    }

    if (loadingToast) {
      toast.dismiss(loadingToast);
      toast.success(`Aspirasi ID #${id} berhasil diperbarui.`);
      loadingToast = null;
    }

    fetchData(); // Memperbarui daftar dari server
    setSelectedId(null);
    setFeedback("");
    setNewStatus("");
    setProofPhotoFile(null);
    setProofPhotoPreview("");
    } catch (err) {
      console.error("Error Detail:", err.response?.data);
      toast.error(
        err?.response?.data?.error?.message ||
          "Data tidak ditemukan atau akses ditolak. Pastikan Role Admin sekolah memiliki izin Update dan Upload.",
      );
    } finally {
      if (loadingToast) {
        toast.dismiss(loadingToast);
      }
    }
  };

  const onSelectProofPhoto = (file) => {
    if (!file) {
      setProofPhotoFile(null);
      setProofPhotoPreview("");
      return;
    }

    const maxSizeMb = 5;
    if (!file.type?.startsWith("image/")) {
      toast.error("File harus berupa gambar.");
      return;
    }

    if (file.size > maxSizeMb * 1024 * 1024) {
      toast.error("Ukuran gambar maksimal 5 MB.");
      return;
    }

    setProofPhotoFile(file);
    setProofPhotoPreview(URL.createObjectURL(file));
  };

  const handleDeleteAspirasi = async (aspirasi) => {
    const attrs = aspirasi?.attributes || aspirasi || {};
    const numericId = aspirasi?.id;
    const documentId = aspirasi?.documentId || attrs?.documentId;
    const targetId = documentId || numericId;

    if (!targetId) {
      toast.error("ID aspirasi tidak valid.");
      return;
    }

    const loadingToast = toast.loading("Menghapus aspirasi...");
    setDeletingAspirasiId(String(targetId));

    try {
      const baseEndpoint =
        localStorage.getItem("aspirasi_endpoint") ||
        "http://localhost:1337/api/input-aspirasis";

      const idCandidates = [...new Set([targetId, numericId].filter(Boolean).map(String))];

      let deleted = false;
      let lastError = null;

      for (const id of idCandidates) {
        try {
          await axios.delete(`${baseEndpoint}/${id}`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });
          deleted = true;
          break;
        } catch (err) {
          lastError = err;
        }
      }

      if (!deleted) {
        throw lastError || new Error("Delete aspirasi gagal");
      }

      setAllAspirasiRaw((prev) =>
        prev.filter((item) => String(item?.id) !== String(numericId)),
      );
      setFilteredAspirasi((prev) =>
        prev.filter((item) => String(item?.id) !== String(numericId)),
      );

      if (
        selectedDetail &&
        String(selectedDetail?.id) === String(numericId)
      ) {
        setSelectedDetail(null);
      }

      if (
        selectedId &&
        (String(selectedId) === String(targetId) ||
          String(selectedId) === String(numericId))
      ) {
        setSelectedId(null);
        setFeedback("");
        setNewStatus("");
      }

      toast.success("Aspirasi berhasil dihapus.", { id: loadingToast });
      fetchData();
    } catch (error) {
      console.error("Error deleting aspirasi:", error.response?.data || error);
      toast.error(
        error.response?.data?.error?.message ||
          "Gagal menghapus aspirasi. Pastikan izin role sudah benar.",
        { id: loadingToast },
      );
    } finally {
      setDeletingAspirasiId(null);
    }
  };

  const openDeleteAspirasiConfirm = (aspirasi) => {
    setAspirasiDeleteCandidate(aspirasi);
  };

  const confirmDeleteAspirasi = async () => {
    if (!aspirasiDeleteCandidate) return;
    const target = aspirasiDeleteCandidate;
    setAspirasiDeleteCandidate(null);
    await handleDeleteAspirasi(target);
  };

  const fetchSiswaForDeleteModal = async () => {
    setIsLoadingSiswaDelete(true);

    try {
      const siswaRes = await axios.get(
        "http://localhost:1337/api/siswas?pagination[page]=1&pagination[pageSize]=200&sort=nis:asc",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const siswaRows = (siswaRes.data?.data || []).map((item) => {
        const attrs = item.attributes || item;
        return {
          id: item.id,
          nis: String(attrs?.nis || "").trim(),
          kelas: String(attrs?.kelas || "-").trim(),
        };
      });

      setAllSiswaForDelete(siswaRows);
    } catch (error) {
      console.error("Error fetching siswa list:", error.response?.data || error);
      toast.error("Gagal memuat daftar siswa untuk dihapus.");
      setAllSiswaForDelete([]);
    } finally {
      setIsLoadingSiswaDelete(false);
    }
  };

  const handleDeleteSiswaAccount = async (siswaItem) => {
    const nis = String(siswaItem?.nis || "").trim();
    const siswaId = siswaItem?.id;

    if (!nis || !siswaId) {
      toast.error("Data siswa tidak valid.");
      return;
    }

    const loadingToast = toast.loading("Mencari akun siswa...");
    setDeletingSiswaId(String(siswaId));

    try {
      const usersRes = await axios.get(
        "http://localhost:1337/api/users?populate=siswa",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const users = usersRes.data || [];
      const targetUsers = users.filter((user) => {
        const siswaRel = user.siswa;
        const relatedSiswaId =
          (typeof siswaRel === "number" && siswaRel) ||
          siswaRel?.id ||
          siswaRel?.data?.id ||
          null;
        const siswaNis =
          siswaRel?.nis ||
          siswaRel?.data?.attributes?.nis ||
          siswaRel?.data?.nis;

        return (
          String(user.username || "").trim() === nis ||
          String(siswaNis || "").trim() === nis ||
          String(relatedSiswaId || "") === String(siswaId)
        );
      });

      let deletedUsersCount = 0;
      for (const user of targetUsers) {
        try {
          await axios.delete(`http://localhost:1337/api/users/${user.id}`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });
          deletedUsersCount += 1;
        } catch (deleteUserErr) {
          console.error(
            "Gagal menghapus user terkait siswa:",
            deleteUserErr.response?.data || deleteUserErr,
          );
        }
      }

      await axios.delete(`http://localhost:1337/api/siswas/${siswaId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setAllSiswaForDelete((prev) => prev.filter((item) => item.id !== siswaId));
      toast.success(
        deletedUsersCount > 0
          ? `Data siswa dan ${deletedUsersCount} akun user berhasil dihapus.`
          : "Data siswa berhasil dihapus (akun user tidak ditemukan).",
        { id: loadingToast },
      );
    } catch (error) {
      console.error("Error deleting siswa account:", error.response?.data);
      toast.error(
        error.response?.data?.error?.message ||
          "Gagal menghapus akun siswa. Pastikan izin role sudah benar.",
        { id: loadingToast },
      );
    } finally {
      setDeletingSiswaId(null);
    }
  };

  const openDeleteSiswaConfirm = (siswaItem) => {
    setSiswaDeleteCandidate(siswaItem);
  };

  const confirmDeleteSiswaAccount = async () => {
    if (!siswaDeleteCandidate) return;
    const target = siswaDeleteCandidate;
    setSiswaDeleteCandidate(null);
    await handleDeleteSiswaAccount(target);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("guru");
    localStorage.removeItem("userType");
    toast.success("Logout berhasil.");
    setTimeout(() => {
      navigate("/");
    }, 300);
  };

  const handleViewDetail = async (aspirasi) => {
    setSelectedDetail(aspirasi);
    setIsLoadingDetail(true);
    setDetailLaporanFotoUrl("");
    setDetailBuktiPerbaikanUrl("");

    try {
      const recordId = aspirasi?.documentId || aspirasi?.id;
      if (!recordId) return;

      const baseEndpoint =
        localStorage.getItem("aspirasi_endpoint") ||
        "http://localhost:1337/api/input-aspirasis";
      const detailUrl = `${baseEndpoint}/${recordId}?publicationState=preview&populate[0]=foto_bukti&populate[1]=foto&populate[2]=foto_bukti_perbaikan&populate[siswa][populate][0]=foto_profile&populate[siswa][populate][1]=foto_profil`;
      const numericId = aspirasi?.id;

      const detailRes = await axios.get(
        detailUrl,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      let detailedItem = detailRes.data?.data;

      // Fallback: jika media kosong karena permission role authenticated,
      // ambil ulang tanpa token untuk mengambil field media yang diizinkan public.
      const withAttrs = detailedItem?.attributes || detailedItem || {};
      const noFotoLaporan = !getMediaUrl(withAttrs.foto_bukti) && !getMediaUrl(withAttrs.foto);
      const noFotoPerbaikan =
        !getMediaUrl(withAttrs.foto_bukti_perbaikan) &&
        !getMediaUrl(withAttrs.foto_bukti);

      if (noFotoLaporan || noFotoPerbaikan) {
        try {
          const publicDetailUrl = numericId
            ? `${baseEndpoint}/${numericId}?populate=*`
            : detailUrl;
          const publicRes = await axios.get(publicDetailUrl);
          const publicItem = publicRes.data?.data;
          if (publicItem) {
            const pAttrs = publicItem?.attributes || publicItem || {};
            const dAttrs = detailedItem?.attributes || detailedItem || {};
            const merged = {
              ...dAttrs,
              ...pAttrs,
              foto_bukti: pickBestMedia(pAttrs.foto_bukti, dAttrs.foto_bukti),
              foto: pickBestMedia(pAttrs.foto, dAttrs.foto),
              foto_bukti_perbaikan: pickBestMedia(
                pAttrs.foto_bukti_perbaikan,
                dAttrs.foto_bukti_perbaikan,
              ),
              foto_bukti: pickBestMedia(pAttrs.foto_bukti, dAttrs.foto_bukti),
              siswa: pAttrs.siswa || dAttrs.siswa || null,
            };

            detailedItem = detailedItem?.attributes
              ? { ...detailedItem, attributes: merged }
              : merged;
          }
        } catch (publicErr) {
          console.warn(
            "Fallback detail public gagal:",
            publicErr.response?.data || publicErr,
          );
        }
      }

      if (detailedItem) {
        setSelectedDetail((prev) => {
          if (!prev) return detailedItem;

          const prevItem = prev.attributes || prev;
          const nextItem = detailedItem.attributes || detailedItem;

          const mergedItem = {
            ...prevItem,
            ...nextItem,
            foto_bukti: pickBestMedia(nextItem?.foto_bukti, prevItem?.foto_bukti),
            foto: pickBestMedia(nextItem?.foto, prevItem?.foto),
            foto_bukti_perbaikan: pickBestMedia(
              nextItem?.foto_bukti_perbaikan,
              prevItem?.foto_bukti_perbaikan,
            ),
            foto_bukti: pickBestMedia(nextItem?.foto_bukti, prevItem?.foto_bukti),
          };

          if (detailedItem.attributes) {
            return {
              ...detailedItem,
              attributes: mergedItem,
            };
          }

          return mergedItem;
        });
      }

      const selectedItem = (detailedItem?.attributes || detailedItem || {});
      const laporanUrlDirect = getMediaUrl(selectedItem.foto_bukti) || getMediaUrl(selectedItem.foto);
      const buktiUrlDirect =
        getMediaUrl(selectedItem.foto_bukti_perbaikan) ||
        getMediaUrl(selectedItem.foto_bukti);

      const fallbackAspirasi =
        allAspirasiRaw.find((row) => String(row?.id) === String(recordId)) || null;
      const fallbackItem = fallbackAspirasi?.attributes || fallbackAspirasi || {};

      let laporanUrl = laporanUrlDirect || getMediaUrl(fallbackItem.foto_bukti) || getMediaUrl(fallbackItem.foto);
      let buktiUrl =
        buktiUrlDirect ||
        getMediaUrl(fallbackItem.foto_bukti_perbaikan) ||
        getMediaUrl(fallbackItem.foto_bukti);

      if (!laporanUrl) {
        const fotoId =
          getMediaId(selectedItem.foto_bukti) ||
          getMediaId(selectedItem.foto) ||
          getMediaId(fallbackItem.foto_bukti) ||
          getMediaId(fallbackItem.foto);
        laporanUrl = await resolveUploadFileUrlById(fotoId);
      }

      if (!buktiUrl) {
        const buktiId =
          getMediaId(selectedItem.foto_bukti_perbaikan) ||
          getMediaId(selectedItem.foto_bukti) ||
          getMediaId(fallbackItem.foto_bukti_perbaikan) ||
          getMediaId(fallbackItem.foto_bukti);
        buktiUrl = await resolveUploadFileUrlById(buktiId);
      }

      setDetailLaporanFotoUrl(laporanUrl || "");
      setDetailBuktiPerbaikanUrl(buktiUrl || "");
    } catch (error) {
      console.warn("Gagal memuat detail aspirasi penuh:", error.response?.data || error);
    } finally {
      setIsLoadingDetail(false);
    }
  };

  const closeDetail = () => {
    setSelectedDetail(null);
    setDetailLaporanFotoUrl("");
    setDetailBuktiPerbaikanUrl("");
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

  const statusIconSrc = activeStatus
    ? `/icons/${activeStatus.toLowerCase()}.png`
    : "/icons/info.png";

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-black to-gray-800 text-white p-8 relative overflow-hidden">
        <div className="container mx-auto flex justify-between items-center relative z-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 backdrop-blur-sm rounded-full border border-white/20 mb-2">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-xs font-medium">Selamat datang Guru Pengelola</span>
            </div>
            <h1
              className="text-5xl font-black"
              style={{ fontFamily: '"Bebas Neue", sans-serif' }}
            >
              DASHBOARD GURU
            </h1>
            <p className="text-blue-200">
              {time.toLocaleDateString("id-ID", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </p>

            <div className="mt-4 inline-flex items-center gap-4 bg-white/10 backdrop-blur-sm px-6 py-3 rounded-xl border border-white/20">
              <div className="flex items-center gap-2">
                <User size={16} className="text-blue-300" />
                <span className="text-sm text-blue-200">Role:</span>
                <span className="font-bold">Guru</span>
              </div>
              <div className="w-px h-4 bg-white/20"></div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-blue-200">Akses:</span>
                <span className="font-bold">Manajemen Aspirasi</span>
              </div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-6 py-3 rounded-2xl border border-white hover:bg-rose-800 text-white transition-all"
          >
            <LogOut size={18} /> <span className="font-semibold">Logout</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto p-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {stats.map((stat, idx) => (
            <div
              key={idx}
              onClick={() => handleFilterStatus(stat.status)}
              className={`${stat.bgPattern} rounded-3xl p-8 cursor-pointer transform hover:scale-105 transition-all duration-300 shadow-xl border-4 border-gray-200 ${
                activeStatus === stat.status ? "ring-4 ring-black" : ""
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`${stat.color} rounded-2xl p-4`}>
                  <img
                    src={stat.gifUrl}
                    alt={stat.label}
                    className="w-16 h-16 object-contain"
                  />
                </div>
                <div className="text-right">
                  <div
                    className="text-5xl font-black text-gray-900"
                    style={{ fontFamily: '"Bebas Neue", sans-serif' }}
                  >
                    {stat.count}
                  </div>
                  <div className="text-sm text-gray-500 font-semibold">
                    {stat.description}
                  </div>
                </div>
              </div>
              <div
                className="text-2xl font-black text-gray-800"
                style={{ fontFamily: '"Space Grotesk", sans-serif' }}
              >
                {stat.label.toUpperCase()}
              </div>
            </div>
          ))}
        </div>

        {/* Tombol Admin Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8 max-w-6xl mx-auto">
          {/* Tombol Tambah Kategori */}
          <button
            onClick={() => setShowKategoriModal(true)}
            className="bg-white border-2 border-gray-200 hover:border-black text-black p-4 rounded-xl font-bold transition-all shadow-md hover:shadow-lg transform hover:scale-105 flex items-center justify-center gap-2 active:border-black active:scale-100"
          >
            <FolderPlus size={20} />
            <span className="text-base">Tambah Kategori Baru</span>
          </button>

          {/* Tombol Tambah Akun Siswa */}
          <button
            onClick={() => setShowSiswaModal(true)}
            className="bg-white border-2 border-gray-200 hover:border-black text-black p-4 rounded-xl font-bold transition-all shadow-md hover:shadow-lg transform hover:scale-105 flex items-center justify-center gap-2 active:border-black active:scale-100"
          >
            <UserPlus size={20} />
            <span className="text-base">Tambah Akun Siswa</span>
          </button>

          {/* Tombol Hapus Akun Siswa */}
          <button
            onClick={() => {
              setShowDeleteSiswaModal(true);
              fetchSiswaForDeleteModal();
            }}
            className="bg-white border-2 border-gray-200 hover:border-black text-black p-4 rounded-xl font-bold transition-all shadow-md hover:shadow-lg transform hover:scale-105 flex items-center justify-center gap-2 active:border-black active:scale-100"
          >
            <Trash2 size={20} />
            <span className="text-base">Hapus Akun Siswa</span>
          </button>
        </div>

        {/* Filtered List */}
        {activeStatus && (
          <>
            <div className="bg-white rounded-3xl p-8 shadow-xl border-2 border-gray-200 mb-6">
              <h2
                className="text-3xl font-black mb-6 text-gray-800"
                style={{ fontFamily: '"Bebas Neue", sans-serif' }}
              >
                <span className="flex items-center gap-3">
                  <img
                    src={statusIconSrc}
                    alt="Daftar Aspirasi"
                    className="w-8 h-8 object-contain"
                  />
                  DAFTAR ASPIRASI: {activeStatus.toUpperCase()}
                </span>
              </h2>

              <div className="mb-6 bg-gray-50 border-2 border-gray-200 rounded-2xl p-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">
                      Mode Filter Waktu
                    </label>
                    <select
                      value={filterMode}
                      onChange={(e) => setFilterMode(e.target.value)}
                      className="w-full border-2 border-gray-200 rounded-xl px-3 py-2 text-sm focus:border-black outline-none bg-white"
                    >
                      <option value="all">Semua Tanggal</option>
                      <option value="date">Per Tanggal</option>
                      <option value="month">Per Bulan</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">
                      Tanggal
                    </label>
                    <input
                      type="date"
                      value={filterDate}
                      onChange={(e) => {
                        setFilterDate(e.target.value);
                        if (e.target.value) setFilterMode("date");
                      }}
                      className="w-full border-2 border-gray-200 rounded-xl px-3 py-2 text-sm focus:border-black outline-none bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-600 mb-1">
                      Bulan
                    </label>
                    <input
                      type="month"
                      value={filterMonth}
                      onChange={(e) => {
                        setFilterMonth(e.target.value);
                        if (e.target.value) setFilterMode("month");
                      }}
                      className="w-full border-2 border-gray-200 rounded-xl px-3 py-2 text-sm focus:border-black outline-none bg-white"
                    />
                  </div>

                  <div className="flex items-end">
                    <button
                      onClick={() => {
                        setFilterMode("all");
                        setFilterDate("");
                        setFilterMonth("");
                      }}
                      className="w-full border-2 border-gray-300 text-gray-700 bg-white rounded-xl px-3 py-2 text-sm font-bold hover:border-black transition-colors"
                    >
                      Reset Filter
                    </button>
                  </div>
                </div>
              </div>

              {filteredAspirasi.length === 0 ? (
                <div className="text-center py-12">
                  <AlertCircle
                    size={48}
                    className="mx-auto text-gray-400 mb-4"
                  />
                  <p className="text-gray-500 font-semibold">
                    Tidak ada aspirasi dengan status {activeStatus}
                  </p>
                </div>
              ) : (
                <div className="space-y-4 max-h-[600px] overflow-y-auto scrollbar-hide pr-2">
                  {filteredAspirasi.map((asp) => {
                    const item = asp.attributes || asp;
                    const status =
                      item.status_aspirasi || item.status || "pending";
                    const recordId = asp.documentId || asp.id;
                    const isDeletingThisAspirasi =
                      deletingAspirasiId &&
                      (String(deletingAspirasiId) === String(recordId) ||
                        String(deletingAspirasiId) === String(asp.id));

                    const siswaIdentity = resolveSiswaIdentity(item);
                    const namaSiswa = siswaIdentity.nama;
                    const nis = siswaIdentity.nis;
                    const kelas = siswaIdentity.kelas;
                    const fotoProfilSiswa = siswaIdentity.fotoProfilUrl;

                    return (
                      <div
                        key={asp.id}
                        className="bg-gray-50 rounded-2xl p-6 border-2 border-gray-200 hover:border-black transition-all hover:shadow-lg"
                      >
                        <div className="flex justify-between items-start mb-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <span className="text-sm font-bold text-gray-500">
                                ID #{asp.id}
                              </span>
                              <span
                                className={`px-3 py-1 rounded-full text-xs font-bold border-2 ${getStatusBadge(status)}`}
                              >
                                {status}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <img
                                src="/public/icons/location.png"
                                alt="Location Icon"
                                className="w-5 h-5"
                              />
                              <p className="text-gray-700 font-semibold">
                                {item.lokasi || "Lokasi tidak disebutkan"}
                              </p>
                            </div>

                            {/* Identitas Siswa */}
                            <div className="mt-3 bg-white/70 rounded-xl border border-gray-200 px-3 py-2 flex items-center gap-3 w-fit">
                              <img
                                src={fotoProfilSiswa || "/icons/people.png"}
                                alt="Foto Profil Siswa"
                                className="w-11 h-11 rounded-full object-cover border border-gray-300"
                                onError={(e) => {
                                  e.currentTarget.src = "/icons/people.png";
                                }}
                              />
                              <div className="leading-tight">
                                <p className="text-sm font-bold text-gray-800">
                                  {namaSiswa || "-"}
                                </p>
                                <p className="text-xs text-gray-500">
                                  NIS: {nis} | Kelas: {kelas}
                                </p>
                              </div>
                            </div>

                            <div className="mt-2 space-y-1">
                              {/* Baris Tanggal */}
                              <div className="flex items-center gap-1 text-sm text-gray-500">
                                <img
                                  src="/public/icons/schedule.png"
                                  alt="Date"
                                  className="w-4 h-4"
                                />
                                <span>{formatDate(item.createdAt)}</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleViewDetail(asp)}
                              className="bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-xl transition-all"
                              title="Lihat Detail"
                            >
                              <Eye size={20} />
                            </button>
                            <button
                              onClick={() => {
                                setSelectedId(recordId);
                                setFeedback(item.feedback || "");
                                setNewStatus(status);
                                setProofPhotoFile(null);
                                setProofPhotoPreview(
                                  getMediaUrl(item.foto_bukti_perbaikan) ||
                                    getMediaUrl(item.foto_bukti),
                                );
                              }}
                              className="bg-green-600 hover:bg-green-700 text-white p-3 rounded-xl transition-all"
                              title="Tanggapi"
                            >
                              <MessageSquare size={20} />
                            </button>
                            <button
                              onClick={() => openDeleteAspirasiConfirm(asp)}
                              disabled={Boolean(isDeletingThisAspirasi)}
                              className="bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white p-3 rounded-xl transition-all disabled:cursor-not-allowed"
                              title="Hapus Aspirasi"
                            >
                              <Trash2 size={20} />
                            </button>
                          </div>
                        </div>

                        <div className="bg-white rounded-xl p-4 border border-gray-200">
                          <p className="text-gray-700 text-sm line-clamp-2">
                            {item.ket || "Tidak ada keterangan"}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* MODAL KONFIRMASI HAPUS ASPIRASI */}
      {aspirasiDeleteCandidate && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[60] animate-fadeIn">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl animate-slideUp border-2 border-gray-200">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-11 h-11 bg-red-100 rounded-xl flex items-center justify-center border-2 border-red-200">
                <Trash2 className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-800">Konfirmasi Hapus</h3>
                <p className="text-sm text-gray-500">Aspirasi akan dihapus permanen</p>
              </div>
            </div>

            <p className="text-sm text-gray-700 leading-relaxed mb-5">
              Yakin ingin menghapus aspirasi ID #
              {aspirasiDeleteCandidate?.id ||
                aspirasiDeleteCandidate?.documentId ||
                aspirasiDeleteCandidate?.attributes?.documentId}
              ? Tindakan ini tidak bisa dibatalkan.
            </p>

            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setAspirasiDeleteCandidate(null)}
                className="bg-gray-200 text-gray-700 py-2.5 px-5 rounded-xl font-bold hover:bg-gray-300 transition-colors"
              >
                Batal
              </button>
              <button
                onClick={confirmDeleteAspirasi}
                disabled={Boolean(deletingAspirasiId)}
                className="bg-red-600 text-white py-2.5 px-5 rounded-xl font-bold hover:bg-red-700 transition-colors disabled:bg-red-400 disabled:cursor-not-allowed"
              >
                {deletingAspirasiId ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DETAIL */}
      {selectedDetail && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn"
          onClick={closeDetail}
        >
          <div
            className="bg-white rounded-3xl max-w-3xl w-full shadow-2xl animate-slideUp"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="bg-gradient-to-br from-black to-gray-700 text-white p-5 rounded-t-3xl">
              <div className="flex justify-between items-start">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-white/20 backdrop-blur-sm rounded-2xl">
                    <img
                      src="/public/icons/preview.png"
                      alt="Icon Detail"
                      className="w-6 h-6 ml-1 brightness-0 invert"
                    />
                  </div>
                  <div>
                    <h2
                      className="text-2xl font-black"
                      style={{ fontFamily: '"Bebas Neue", sans-serif' }}
                    >
                      DETAIL ASPIRASI
                    </h2>
                    <p className="text-blue-200 text-xs mt-0.5">
                      ID Laporan: #{selectedDetail.id}
                    </p>
                  </div>
                </div>

                {/* Tombol Close */}
                <button
                  onClick={closeDetail}
                  className="p-2 hover:bg-white/20 rounded-full transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* MODAL CONTENT */}
            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto scrollbar-hide">
              {isLoadingDetail && (
                <div className="text-sm text-gray-500 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2">
                  Memuat detail terbaru...
                </div>
              )}
              {(() => {
                const item = selectedDetail.attributes || selectedDetail;
                const status = item.status_aspirasi || item.status || "pending";
                const fallbackAspirasi =
                  allAspirasiRaw.find(
                    (row) => String(row?.id) === String(selectedDetail?.id),
                  ) || null;
                const fallbackItem =
                  fallbackAspirasi?.attributes || fallbackAspirasi || {};
                const laporanFotoUrl =
                  detailLaporanFotoUrl ||
                  getMediaUrl(item.foto_bukti) ||
                  getMediaUrl(item.foto) ||
                  getMediaUrl(fallbackItem.foto_bukti) ||
                  getMediaUrl(fallbackItem.foto);
                const buktiPerbaikanUrl =
                  detailBuktiPerbaikanUrl ||
                  getMediaUrl(item.foto_bukti_perbaikan) ||
                  getMediaUrl(item.foto_bukti) ||
                  getMediaUrl(fallbackItem.foto_bukti_perbaikan) ||
                  getMediaUrl(fallbackItem.foto_bukti);

                const siswaIdentity = resolveSiswaIdentity(item);
                const namaSiswa = siswaIdentity.nama;
                const nis = siswaIdentity.nis;
                const kelas = siswaIdentity.kelas;
                const fotoProfilSiswa = siswaIdentity.fotoProfilUrl;

                return (
                  <>
                    {/* Status Badge */}
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-gray-500 uppercase">
                        Status:
                      </span>
                      <span
                        className={`px-3 py-1.5 rounded-full text-xs font-bold border-2 ${getStatusBadge(status)}`}
                      >
                        {status}
                      </span>
                    </div>

                    <div className="bg-gray-50 rounded-2xl p-4 border-2 border-gray-200 flex items-center gap-3">
                      <img
                        src={fotoProfilSiswa || "/icons/people.png"}
                        alt="Foto Profil Pelapor"
                        className="w-14 h-14 rounded-full object-cover border-2 border-gray-300"
                        onError={(e) => {
                          e.currentTarget.src = "/icons/people.png";
                        }}
                      />
                      <div>
                        <p className="text-xs font-bold text-gray-500 uppercase">
                          Profil Pelapor
                        </p>
                        <p className="text-base font-bold text-gray-900">{namaSiswa}</p>
                        <p className="text-sm text-gray-600">
                          NIS: {nis} | Kelas: {kelas}
                        </p>
                      </div>
                    </div>

                    {/* Info Grid */}
                    <div className="grid grid-cols-2 gap-3">
                      {/* Lokasi */}
                      <div className="bg-blue-50 rounded-2xl p-4 border-2 border-blue-100">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="p-1.5 bg-blue-500 rounded-lg">
                            <img
                              src="public/icons/location.png"
                              alt="Location"
                              className="w-4 h-4 brightness-0 invert"
                            />
                          </div>
                          <h3 className="font-bold text-gray-700 uppercase text-xs">
                            Lokasi
                          </h3>
                        </div>
                        <p className="text-sm font-semibold text-gray-900">
                          {item.lokasi || "Tidak disebutkan"}
                        </p>
                      </div>

                      {/* Tanggal */}
                      <div className="bg-purple-50 rounded-2xl p-4 border-2 border-purple-100">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="p-1.5 bg-purple-500 rounded-lg">
                            <img
                              src="public/icons/schedule.png"
                              alt="Calendar"
                              className="w-4 h-4 brightness-0 invert"
                            />
                          </div>
                          <h3 className="font-bold text-gray-700 uppercase text-xs">
                            Tanggal Laporan
                          </h3>
                        </div>
                        <p className="text-sm font-semibold text-gray-900">
                          {formatDate(item.createdAt)}
                        </p>
                      </div>

                      {/* NIS */}
                      <div className="bg-green-50 rounded-2xl p-4 border-2 border-green-100">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="p-1.5 bg-green-500 rounded-lg">
                            <img
                              src="public/icons/people.png"
                              alt="User"
                              className="w-4 h-4 brightness-0 invert"
                            />
                          </div>
                          <h3 className="font-bold text-gray-700 uppercase text-xs">
                            NIS Pelapor
                          </h3>
                        </div>
                        <p className="text-sm font-semibold text-gray-900">
                          {nis}
                        </p>
                      </div>

                      {/* Kelas (Mortarboard / Graduation Cap) */}
                      <div className="bg-orange-50 rounded-2xl p-4 border-2 border-orange-100">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="p-1.5 bg-orange-500 rounded-lg">
                            <img
                              src="public/icons/mortarboard.png"
                              alt="Class"
                              className="w-4 h-4 brightness-0 invert"
                            />
                          </div>
                          <h3 className="font-bold text-gray-700 uppercase text-xs">
                            Kelas
                          </h3>
                        </div>
                        <p className="text-sm font-semibold text-gray-900">
                          {kelas}
                        </p>
                      </div>
                    </div>

                    {/* Foto Bukti jika ada */}
                    {laporanFotoUrl && (
                      <div className="bg-indigo-50 rounded-2xl p-4 border-2 border-indigo-200">
                        <div className="flex items-center gap-2 mb-3">
                          <div className="p-1.5 bg-indigo-500 rounded-lg">
                            <ImageIcon size={16} className="text-white" />
                          </div>
                          <h3 className="font-bold text-gray-700 uppercase text-xs">
                            Foto Bukti
                          </h3>
                        </div>
                        <img
                          src={laporanFotoUrl}
                          alt="Foto bukti"
                          className="w-full h-64 object-cover rounded-lg border-2 border-indigo-300"
                        />
                      </div>
                    )}

                    {/* Keterangan & Feedback */}
                    <div className={`grid ${item.feedback ? "grid-cols-2" : "grid-cols-1"} gap-3`}>
                      <div className="bg-gray-50 rounded-2xl p-4 border-2 border-gray-200">
                        <div className="flex items-center gap-2 mb-2 ml-1">
                          <div className="p-1.5 bg-gray-600 rounded-lg ml-1 shadow-sm">
                            <img
                              src="/public/icons/preview.png"
                              alt="Description"
                              className="w-4 h-4 ml-1 brightness-0 invert"
                            />
                          </div>
                          <h3 className="font-bold text-gray-700 uppercase text-xs tracking-wide">
                            Keterangan Detail
                          </h3>
                        </div>
                        <div className="px-1">
                          <p className="text-gray-800 leading-relaxed ml-2 whitespace-pre-wrap text-sm">
                            {item.ket || "Tidak ada keterangan"}
                          </p>
                        </div>
                      </div>

                      {item.feedback && (
                        <div className="bg-green-50 rounded-2xl p-4 border-2 border-green-200">
                          <div className="flex items-center gap-2 mb-2">
                            <div className="p-1.5 bg-green-600 rounded-lg">
                              <MessageSquare size={16} className="text-white" />
                            </div>
                            <h3 className="font-bold text-gray-700 uppercase text-xs">
                              Feedback Guru
                            </h3>
                          </div>
                          <p className="text-gray-800 leading-relaxed whitespace-pre-wrap text-sm">
                            {item.feedback}
                          </p>
                        </div>
                      )}
                    </div>

                    {buktiPerbaikanUrl && (
                      <div className="bg-emerald-50 rounded-2xl p-4 border-2 border-emerald-200">
                        <div className="flex items-center gap-2 mb-3">
                          <div className="p-1.5 bg-emerald-600 rounded-lg">
                            <ImageIcon size={16} className="text-white" />
                          </div>
                          <h3 className="font-bold text-gray-700 uppercase text-xs">
                            Foto Bukti Perbaikan Guru
                          </h3>
                        </div>
                        <img
                          src={buktiPerbaikanUrl}
                          alt="Foto bukti perbaikan"
                          className="w-full h-64 object-cover rounded-lg border-2 border-emerald-300"
                        />
                      </div>
                    )}

                    {/* Footer Actions */}
                    <div className="flex justify-end gap-2 pt-3 border-t border-gray-200">
                      <button
                        onClick={closeDetail}
                        className="px-5 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-xl font-semibold transition-all text-sm"
                      >
                        Tutup
                      </button>
                      <button
                        onClick={() => {
                          setSelectedId(
                            selectedDetail.documentId || selectedDetail.id,
                          );
                          setFeedback(item.feedback || "");
                          setNewStatus(status);
                          setProofPhotoFile(null);
                          setProofPhotoPreview(
                            getMediaUrl(item.foto_bukti_perbaikan) ||
                              getMediaUrl(item.foto_bukti),
                          );
                          closeDetail();
                        }}
                        className="px-5 py-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl font-semibold hover:from-green-700 hover:to-emerald-700 transition-all shadow-md hover:shadow-lg text-sm"
                      >
                        Tanggapi
                      </button>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* MODAL EDIT/TANGGAPI */}
      {selectedId && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white rounded-2xl p-8 w-full max-w-md shadow-2xl animate-slideUp">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-gradient-to-br from-green-800 to-emerald-600 rounded-xl flex items-center justify-center shadow-md">
                <img
                  src="/public/icons/response.png"
                  alt="Icon Tanggapi"
                  className="w-7 h-7 brightness-0 invert"
                />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-slate-800">
                  Tanggapi Aspirasi
                </h2>
                <p className="text-sm text-gray-600">ID: #{selectedId}</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
               
                {/* Ganti select lama dengan ini jika ingin pakai PNG */}
                <div className="space-y-2 relative">
                  <label className="block text-sm font-bold text-gray-700">
                    Ubah Status
                  </label>

                  {/* Tombol Utama Dropdown */}
                  <div
                    className="w-full border-2 border-gray-200 p-3 rounded-xl flex items-center justify-between cursor-pointer hover:border-indigo-500 transition-all bg-white"
                    onClick={() => setDropdownOpen(!dropdownOpen)} // Tambahkan state [dropdownOpen, setDropdownOpen] di atas
                  >
                    <div className="flex items-center gap-2">
                      {newStatus ? (
                        <>
                          <img
                            src={`/public/icons/${newStatus}.png`}
                            className="w-5 h-5"
                            alt={newStatus}
                          />
                          <span className="capitalize font-bold text-gray-700">
                            {newStatus}
                          </span>
                        </>
                      ) : (
                        <span className="text-gray-400">Pilih Status...</span>
                      )}
                    </div>
                    <ChevronDown
                      size={20}
                      className={`text-gray-400 transition-transform ${dropdownOpen ? "rotate-180" : ""}`}
                    />
                  </div>

                  {/* Isi List Dropdown */}
                  {dropdownOpen && (
                    <div className="absolute z-10 w-full mt-2 bg-white border-2 border-gray-100 rounded-2xl shadow-xl overflow-hidden animate-fadeIn">
                      {["pending", "proses", "selesai"].map((status) => (
                        <div
                          key={status}
                          className="flex items-center gap-3 p-4 hover:bg-indigo-50 cursor-pointer transition-colors border-b border-gray-50 last:border-none"
                          onClick={() => {
                            setNewStatus(status);
                            setDropdownOpen(false);
                          }}
                        >
                          <img
                            src={`/public/icons/${status}.png`}
                            className="w-6 h-6"
                            alt={status}
                          />
                          <span className="capitalize font-bold text-gray-700">
                            {status}
                          </span>
                          {newStatus === status && (
                            <div className="ml-auto w-2 h-2 bg-indigo-500 rounded-full"></div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  Jawaban / Feedback
                </label>
                <textarea
                  className="w-full border-2 border-gray-200 p-3 rounded-xl h-32 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 transition-all outline-none resize-none"
                  placeholder="Tulis tanggapan Anda di sini..."
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  Foto Bukti Perbaikan (Opsional)
                </label>
                <label className="flex items-center justify-center w-full border-2 border-dashed border-gray-300 hover:border-indigo-500 bg-gray-50 hover:bg-indigo-50 p-4 rounded-xl cursor-pointer transition-all">
                  <div className="text-center">
                    <ImageIcon size={20} className="mx-auto text-indigo-600 mb-1" />
                    <p className="text-sm font-semibold text-gray-700">
                      Pilih foto bukti
                    </p>
                    <p className="text-xs text-gray-500">
                      JPG/PNG maksimal 5 MB
                    </p>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => onSelectProofPhoto(e.target.files?.[0] || null)}
                  />
                </label>
                {proofPhotoPreview && (
                  <div className="mt-3">
                    <img
                      src={proofPhotoPreview}
                      alt="Preview Bukti Perbaikan"
                      className="w-full h-40 object-cover rounded-xl border-2 border-gray-200"
                    />
                    <button
                      type="button"
                      onClick={() => onSelectProofPhoto(null)}
                      className="mt-2 text-xs font-semibold text-rose-600 hover:text-rose-700"
                    >
                      Hapus foto yang dipilih
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => handleUpdate(selectedId)}
                className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 text-white py-3 rounded-xl font-bold hover:from-green-700 hover:to-emerald-700 transition-all shadow-md hover:shadow-lg"
              >
                Simpan & Update
              </button>
              <button
                onClick={() => {
                  setSelectedId(null);
                  setFeedback("");
                  setNewStatus("");
                  setProofPhotoFile(null);
                  setProofPhotoPreview("");
                }}
                className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-xl font-bold hover:bg-gray-300 transition-colors"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL TAMBAH KATEGORI */}
      {showKategoriModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white rounded-2xl p-8 w-full max-w-md shadow-2xl animate-slideUp border-2 border-gray-200">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center shadow-md border-2 border-blue-200">
                <FolderPlus className="w-7 h-7 text-blue-600" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-800">
                  Tambah Kategori Baru
                </h2>
                <p className="text-sm text-gray-500">Buat kategori aspirasi baru</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  Nama Kategori
                </label>
                <input
                  type="text"
                  className="w-full bg-white border-2 border-gray-300 text-gray-800 placeholder-gray-400 p-3 rounded-xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition-all outline-none"
                  placeholder="Contoh: Fasilitas, Akademik, Kebersihan..."
                  value={kategoriName}
                  onChange={(e) => setKategoriName(e.target.value)}
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleCreateKategori}
                className="flex-1 bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition-all shadow-md hover:shadow-lg"
              >
                Buat Kategori
              </button>
              <button
                onClick={() => {
                  setShowKategoriModal(false);
                  setKategoriName("");
                }}
                className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-xl font-bold hover:bg-gray-300 transition-colors"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL TAMBAH AKUN SISWA */}
      {showSiswaModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white rounded-2xl p-8 w-full max-w-md shadow-2xl animate-slideUp border-2 border-gray-200">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center shadow-md border-2 border-purple-200">
                <UserPlus className="w-7 h-7 text-purple-600" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-800">
                  Tambah Akun Siswa
                </h2>
                <p className="text-sm text-gray-500">Buat akun siswa baru</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  NIS (Nomor Induk Siswa)
                </label>
                <input
                  type="text"
                  className="w-full bg-white border-2 border-gray-300 text-gray-800 placeholder-gray-400 p-3 rounded-xl focus:border-purple-500 focus:ring-4 focus:ring-purple-100 transition-all outline-none"
                  placeholder="Contoh: 12345678"
                  value={siswaData.nis}
                  onChange={(e) => setSiswaData({...siswaData, nis: e.target.value})}
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  Kelas
                </label>
                <input
                  type="text"
                  className="w-full bg-white border-2 border-gray-300 text-gray-800 placeholder-gray-400 p-3 rounded-xl focus:border-purple-500 focus:ring-4 focus:ring-purple-100 transition-all outline-none"
                  placeholder="Contoh: X IPA 1"
                  value={siswaData.kelas}
                  onChange={(e) => setSiswaData({...siswaData, kelas: e.target.value})}
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  Email
                </label>
                <input
                  type="email"
                  className="w-full bg-white border-2 border-gray-300 text-gray-800 placeholder-gray-400 p-3 rounded-xl focus:border-purple-500 focus:ring-4 focus:ring-purple-100 transition-all outline-none"
                  placeholder="Contoh: siswa@email.com"
                  value={siswaData.email}
                  onChange={(e) => setSiswaData({...siswaData, email: e.target.value})}
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  Password
                </label>
                <input
                  type="password"
                  className="w-full bg-white border-2 border-gray-300 text-gray-800 placeholder-gray-400 p-3 rounded-xl focus:border-purple-500 focus:ring-4 focus:ring-purple-100 transition-all outline-none"
                  placeholder="Minimal 6 karakter"
                  value={siswaData.password}
                  onChange={(e) => setSiswaData({...siswaData, password: e.target.value})}
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleCreateSiswa}
                className="flex-1 bg-purple-600 text-white py-3 rounded-xl font-bold hover:bg-purple-700 transition-all shadow-md hover:shadow-lg"
              >
                Buat Akun Siswa
              </button>
              <button
                onClick={() => {
                  setShowSiswaModal(false);
                  setSiswaData({ nis: "", kelas: "", email: "", password: "" });
                }}
                className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-xl font-bold hover:bg-gray-300 transition-colors"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI HAPUS AKUN SISWA */}
      {siswaDeleteCandidate && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[70] animate-fadeIn">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl animate-slideUp border-2 border-gray-200">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-11 h-11 bg-red-100 rounded-xl flex items-center justify-center border-2 border-red-200">
                <Trash2 className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-800">Konfirmasi Hapus</h3>
                <p className="text-sm text-gray-500">Akun siswa akan dihapus permanen</p>
              </div>
            </div>

            <p className="text-sm text-gray-700 leading-relaxed mb-5">
              Yakin ingin menghapus akun siswa dengan NIS {siswaDeleteCandidate?.nis}? Tindakan ini tidak bisa dibatalkan.
            </p>

            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setSiswaDeleteCandidate(null)}
                className="bg-gray-200 text-gray-700 py-2.5 px-5 rounded-xl font-bold hover:bg-gray-300 transition-colors"
              >
                Batal
              </button>
              <button
                onClick={confirmDeleteSiswaAccount}
                disabled={Boolean(deletingSiswaId)}
                className="bg-red-600 text-white py-2.5 px-5 rounded-xl font-bold hover:bg-red-700 transition-colors disabled:bg-red-400 disabled:cursor-not-allowed"
              >
                {deletingSiswaId ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL HAPUS AKUN SISWA */}
      {showDeleteSiswaModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white rounded-2xl p-8 w-full max-w-2xl shadow-2xl animate-slideUp border-2 border-gray-200">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center shadow-md border-2 border-red-200">
                <Trash2 className="w-7 h-7 text-red-600" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-800">
                  Hapus Akun Siswa
                </h2>
                <p className="text-sm text-gray-500">
                  Hapus akun siswa yang sudah tidak terpakai
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <p className="text-sm text-gray-600">
                Klik tombol hapus pada siswa yang ingin dihapus.
              </p>

              <div className="max-h-80 overflow-y-auto border-2 border-gray-200 rounded-xl divide-y divide-gray-100">
                {isLoadingSiswaDelete ? (
                  <div className="p-4 text-sm text-gray-500">Memuat data siswa...</div>
                ) : allSiswaForDelete.length === 0 ? (
                  <div className="p-4 text-sm text-gray-500">Tidak ada data siswa.</div>
                ) : (
                  allSiswaForDelete.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="text-sm font-bold text-gray-800">NIS: {item.nis}</p>
                        <p className="text-xs text-gray-500">Kelas: {item.kelas}</p>
                      </div>
                      <button
                        onClick={() => openDeleteSiswaConfirm(item)}
                        disabled={String(deletingSiswaId) === String(item.id)}
                        className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-red-700 transition-colors disabled:bg-red-400 disabled:cursor-not-allowed"
                      >
                        {String(deletingSiswaId) === String(item.id) ? "Menghapus..." : "Hapus"}
                      </button>
                    </div>
                  ))
                )}
              </div>

              <p className="text-sm text-red-600 font-semibold">
                Perhatian: akun yang dihapus tidak dapat dikembalikan.
              </p>
            </div>

            <div className="flex gap-3 mt-6 justify-end">
              <button
                onClick={() => {
                  setShowDeleteSiswaModal(false);
                }}
                className="bg-gray-200 text-gray-700 py-3 px-6 rounded-xl font-bold hover:bg-gray-300 transition-colors"
              >
                Tutup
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
        
        .animate-fadeIn {
          animation: fadeIn 0.3s ease-out;
        }
        
        .animate-slideUp {
          animation: slideUp 0.4s ease-out;
        }
      `}</style>
    </div>
  );
};

export default DashboardGuru;
