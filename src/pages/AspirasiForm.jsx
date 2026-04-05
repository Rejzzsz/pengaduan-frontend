import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, Send, MapPin, FileText, Tag, CheckCircle, Sparkles, Image as ImageIcon, X } from 'lucide-react';
import { toast } from 'react-hot-toast';

const API_BASE_URL = 'http://localhost:1337';

const AspirasiForm = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [siswaData, setSiswaData] = useState(null);
  const [formData, setFormData] = useState({
    lokasi: '',
    kategori: '', // ID kategori
    ket: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fotoAspirasiFile, setFotoAspirasiFile] = useState(null);
  const [fotoAspirasiPreview, setFotoAspirasiPreview] = useState('');

  // Ambil data siswa dari localStorage saat component mount
  useEffect(() => {
    const storedSiswaData = localStorage.getItem('siswaData');
    if (storedSiswaData) {
      const parsedData = JSON.parse(storedSiswaData);
      setSiswaData(parsedData);
      console.log('Data siswa dari login:', parsedData);
    } else {
      toast.error('Data siswa tidak ditemukan. Silakan login kembali.');
      navigate('/');
    }

    // Fetch Kategori dari Strapi
    axios.get(`${API_BASE_URL}/api/kategoris`)
      .then(res => {
        console.log('Kategori:', res.data.data);
        setCategories(res.data.data);
      })
      .catch(err => {
        console.error('Error fetching categories:', err);
        toast.error('Gagal memuat kategori.');
      });
  }, [navigate]);

  const onSelectFotoAspirasi = (file) => {
    if (!file) {
      setFotoAspirasiFile(null);
      setFotoAspirasiPreview('');
      return;
    }

    if (!file.type?.startsWith('image/')) {
      toast.error('File harus berupa gambar.');
      return;
    }

    const maxSizeMb = 5;
    if (file.size > maxSizeMb * 1024 * 1024) {
      toast.error('Ukuran foto maksimal 5 MB.');
      return;
    }

    setFotoAspirasiFile(file);
    setFotoAspirasiPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      let uploadedFotoId = null;
      if (fotoAspirasiFile) {
        const uploadData = new FormData();
        uploadData.append('files', fotoAspirasiFile);

        const token = localStorage.getItem('token');
        const uploadRes = await axios.post(
          `${API_BASE_URL}/api/upload`,
          uploadData,
          {
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          },
        );

        uploadedFotoId = uploadRes.data?.[0]?.id || null;
      }

      const selectedKategori = categories.find(
        (cat) => String(cat.id) === String(formData.kategori),
      );
      const kategoriId = formData.kategori ? Number(formData.kategori) : null;
      const kategoriDocumentId =
        selectedKategori?.documentId || selectedKategori?.attributes?.documentId;

      const baseData = {
        nis: siswaData?.nis || siswaData?.attributes?.nis,
        kelas: siswaData?.kelas || siswaData?.attributes?.kelas,
        lokasi: formData.lokasi,
        ket: formData.ket,
        status_aspirasi: "pending",
      };

      const payloadCandidates = [
        {
          data: {
            ...baseData,
            ...(kategoriId ? { kategori: kategoriId } : {}),
            ...(uploadedFotoId ? { foto_bukti: uploadedFotoId } : {}),
          },
        },
        {
          data: {
            ...baseData,
            ...(kategoriId ? { kategori: { connect: [kategoriId] } } : {}),
            ...(uploadedFotoId ? { foto_bukti: { connect: [uploadedFotoId] } } : {}),
          },
        },
        {
          data: {
            ...baseData,
            ...(kategoriDocumentId
              ? { kategori: { connect: [kategoriDocumentId] } }
              : {}),
            ...(uploadedFotoId ? { foto_bukti: uploadedFotoId } : {}),
          },
        },
      ];

      console.log('Sending payload candidates:', payloadCandidates);

      let response = null;
      let lastError = null;
      for (const payload of payloadCandidates) {
        try {
          response = await axios.post(`${API_BASE_URL}/api/input-aspirasis`, payload);
          break;
        } catch (err) {
          lastError = err;
        }
      }

      if (!response) {
        throw lastError || new Error('Gagal mengirim aspirasi');
      }
      
      console.log('Response:', response.data);
      toast.success('Aspirasi berhasil dikirim!');
      setTimeout(() => {
        navigate('/dashboard');
      }, 900);
    } catch (error) {
      console.error('Error submitting:', error.response?.data || error);
      toast.error(
        error.response?.data?.error?.message || 'Gagal mengirim aspirasi',
      );
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 opacity-60"></div>
      <div className="absolute top-0 right-0 w-96 h-96 bg-blue-200 rounded-full blur-3xl opacity-30"></div>
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-purple-200 rounded-full blur-3xl opacity-30"></div>

      <div className="relative z-10 container mx-auto px-6 py-8">
        {/* Header */}
        <button 
          onClick={() => navigate('/dashboard')} 
          className="group inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-8 bg-white/80 backdrop-blur-sm px-6 py-3 rounded-2xl shadow-lg hover:shadow-xl transition-all"
        >
          <ArrowLeft size={20} className="transform group-hover:-translate-x-1 transition-transform" />
          <span className="font-semibold">Kembali ke Dashboard</span>
        </button>

        <div className="max-w-4xl mx-auto">
          {/* Hero Section */}
          <div className="text-center mb-12 animate-fade-in">
           

            {/* Info Siswa yang Login */}
            {siswaData && (
              <div className="mt-8 inline-flex items-center gap-6 bg-white/90 backdrop-blur-sm px-8 py-4 rounded-2xl shadow-lg border-2 border-blue-100">
                <div className="text-left">
                  <p className="text-xs text-gray-500 font-semibold uppercase">Pelapor</p>
                  <p className="text-lg font-bold text-gray-900">NIS: {siswaData?.nis || siswaData?.attributes?.nis}</p>
                </div>
                <div className="w-px h-10 bg-gray-300"></div>
                <div className="text-left">
                  <p className="text-xs text-gray-500 font-semibold uppercase">Kelas</p>
                  <p className="text-lg font-bold text-gray-900">{siswaData?.kelas || siswaData?.attributes?.kelas}</p>
                </div>
              </div>
            )}
          </div>

          {/* Form Card */}
          <div className="bg-white/90 backdrop-blur-xl rounded-3xl shadow-2xl border-2 border-white overflow-hidden">
            <div className="p-10 md:p-12">
              <form onSubmit={handleSubmit} className="space-y-8">
                <div className="space-y-6">
                  <div className="bg-blue-50 rounded-2xl p-6 border-l-4 border-blue-600">
                    <h3 className="text-2xl font-bold text-gray-900 mb-2" 
                        style={{fontFamily: '"Space Grotesk", sans-serif'}}>
                      Form Aspirasi
                    </h3>
                    <p className="text-gray-600">Isi semua data aspirasi dalam satu form berikut</p>
                  </div>

                  <div className="group">
                    <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-3 uppercase tracking-wide">
                      <MapPin size={16} className="text-blue-600" />
                      Lokasi Detail
                    </label>
                    <input 
                      type="text" 
                      required 
                      value={formData.lokasi}
                      className="w-full p-5 border-2 border-gray-200 rounded-2xl focus:border-blue-500 focus:ring-4 focus:ring-blue-100 transition-all text-lg font-medium outline-none"
                      placeholder="Contoh: Ruang Kelas XII RPL 1, Kantin, Toilet Lantai 2, dll."
                      onChange={(e) => setFormData({...formData, lokasi: e.target.value})}
                    />
                    <p className="text-sm text-gray-500 mt-2">
                      Sebutkan lokasi spesifik agar lebih mudah ditindaklanjuti
                    </p>
                  </div>

                  <div className="group">
                    <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-3 uppercase tracking-wide">
                      <Tag size={16} className="text-purple-600" />
                      Kategori Masalah
                    </label>
                    <select 
                      required 
                      value={formData.kategori}
                      className="w-full p-5 border-2 border-gray-200 rounded-2xl focus:border-purple-500 focus:ring-4 focus:ring-purple-100 transition-all text-lg font-medium outline-none appearance-none bg-white cursor-pointer"
                      onChange={(e) => setFormData({...formData, kategori: e.target.value})}
                    >
                      <option value="">-- Pilih Kategori --</option>
                      {categories.map(cat => (
                        <option key={cat.id} value={cat.id}>
                          {cat.attributes?.ket_kategori || cat.ket_kategori || 'Tanpa Nama'}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="group">
                    <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-3 uppercase tracking-wide">
                      <FileText size={16} className="text-purple-600" />
                      Keterangan Lengkap
                    </label>
                    <textarea 
                      required 
                      value={formData.ket}
                      className="w-full p-5 border-2 border-gray-200 rounded-2xl focus:border-purple-500 focus:ring-4 focus:ring-purple-100 transition-all text-lg font-medium outline-none h-40 resize-none"
                      placeholder="Jelaskan masalah Anda secara detail. Semakin lengkap informasi yang Anda berikan, semakin baik kami dapat membantu..."
                      onChange={(e) => setFormData({...formData, ket: e.target.value})}
                    ></textarea>
                    <p className="text-sm text-gray-500 mt-2">
                      {formData.ket.length} karakter
                    </p>
                  </div>

                  <div className="group">
                    <label className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-3 uppercase tracking-wide">
                      <ImageIcon size={16} className="text-purple-600" />
                      Foto Bukti (Opsional)
                    </label>

                    <label className="flex items-center justify-center w-full border-2 border-dashed border-gray-300 hover:border-purple-500 bg-gray-50 hover:bg-purple-50 rounded-2xl p-6 cursor-pointer transition-all">
                      <div className="text-center">
                        <ImageIcon size={24} className="mx-auto text-purple-600 mb-2" />
                        <p className="text-sm font-bold text-gray-700">Klik untuk pilih foto</p>
                        <p className="text-xs text-gray-500">Format JPG/PNG, maksimal 5 MB</p>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => onSelectFotoAspirasi(e.target.files?.[0] || null)}
                      />
                    </label>

                    {fotoAspirasiPreview && (
                      <div className="mt-3 relative">
                        <img
                          src={fotoAspirasiPreview}
                          alt="Preview foto aspirasi"
                          className="w-full h-52 object-cover rounded-2xl border-2 border-purple-200"
                        />
                        <button
                          type="button"
                          onClick={() => onSelectFotoAspirasi(null)}
                          className="absolute top-2 right-2 bg-white/95 hover:bg-white text-gray-700 p-2 rounded-full shadow"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    )}
                  </div>

                  <button 
                    type="submit"
                    disabled={!formData.lokasi || !formData.kategori || !formData.ket || isSubmitting}
                    className="w-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 disabled:from-gray-300 disabled:to-gray-400 text-white py-5 rounded-2xl font-bold text-lg flex items-center justify-center gap-3 shadow-lg hover:shadow-xl transition-all transform hover:-translate-y-1 disabled:transform-none group relative overflow-hidden"
                  >
                    {isSubmitting ? (
                      <>
                        <div className="w-6 h-6 border-3 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span>Mengirim...</span>
                      </>
                    ) : (
                      <>
                        <span className="absolute inset-0 bg-white/20 transform -skew-x-12 -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></span>
                        <Send size={20} className="transform group-hover:translate-x-1 transition-transform" />
                        <span className="relative">Kirim Sekarang</span>
                        <CheckCircle size={20} />
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>

            {/* Form Footer */}
            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 px-10 py-6 border-t-2 border-gray-100">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-gray-600 font-medium">Data Anda Aman & Terenkripsi</span>
                </div>
                <span className="text-gray-500">Satu Form Aspirasi</span>
              </div>
            </div>
          </div>

          {/* Info Cards */}
          <div className="grid md:grid-cols-2 gap-6 mt-8">
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border-2 border-blue-100">
              <h4 className="font-bold text-gray-900 mb-2 flex items-center gap-2">
                <CheckCircle className="text-blue-600" size={20} />
                Privasi Terjaga
              </h4>
              <p className="text-gray-600 text-sm">
                Identitas Anda akan dirahasiakan. Hanya tim yang berwenang yang dapat mengakses laporan Anda.
              </p>
            </div>
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border-2 border-indigo-100">
              <h4 className="font-bold text-gray-900 mb-2 flex items-center gap-2">
                <Sparkles className="text-indigo-600" size={20} />
                Respon Cepat
              </h4>
              <p className="text-gray-600 text-sm">
                Tim kami akan merespons laporan Anda dalam waktu maksimal 24 jam.
              </p>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Space+Grotesk:wght@400;700;900&family=Crimson+Pro:wght@400;600&display=swap');
        
        @keyframes fade-in {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .animate-fade-in {
          animation: fade-in 0.8s ease-out;
        }
      `}</style>
    </div>
  );
};

export default AspirasiForm;

