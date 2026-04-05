import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  UserCircle,
  ArrowRight,
  Lock,
  AlertCircle,
  GraduationCap,
  BookOpen,
} from "lucide-react";
import axios from "axios";
import Swal from "sweetalert2";
import profilegif from "../assets/profile.gif";
import wira from "../assets/wira.webp";
const AuthPage = () => {
  const navigate = useNavigate();
  const [loginType, setLoginType] = useState("siswa");
  const [formData, setFormData] = useState({
    identifier: "", // Untuk NIS (Siswa) atau Email (Guru)
    password: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  // Handler untuk Login
  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      if (loginType === "siswa") {
        const response = await axios.post(
          "http://localhost:1337/api/auth/local",
          {
            identifier: formData.identifier,
            password: formData.password,
          },
        );

        const userDetail = await axios.get(
          "http://localhost:1337/api/users/me?populate=siswa",
          {
            headers: { Authorization: `Bearer ${response.data.jwt}` },
          },
        );

        localStorage.setItem("token", response.data.jwt);
        localStorage.setItem("user", JSON.stringify(response.data.user));
        localStorage.setItem(
          "siswaData",
          JSON.stringify(userDetail.data.siswa),
        );
        localStorage.setItem("userType", "siswa");

        // Success Popup untuk Siswa
        Swal.fire({
          title: "Login Berhasil!",
          text: `Selamat datang, ${response.data.user.username}!`,
          icon: "success",
          confirmButtonText: "Lanjutkan",
          confirmButtonColor: "#2563eb",
          timer: 3000,
          timerProgressBar: true,
          draggable: true,
        }).then(() => {
          navigate("/dashboard");
        });
      } else {
        // Login Guru cukup lewat auth/local agar tidak tergantung collection "gurus"
        const authRes = await axios.post("http://localhost:1337/api/auth/local", {
          identifier: formData.identifier,
          password: formData.password,
        });

        let guruProfile = authRes.data.user;
        try {
          const userDetail = await axios.get("http://localhost:1337/api/users/me", {
            headers: { Authorization: `Bearer ${authRes.data.jwt}` },
          });
          guruProfile = userDetail.data || authRes.data.user;
        } catch (profileErr) {
          console.warn("Gagal ambil detail guru dari /users/me, pakai data auth.", {
            status: profileErr?.response?.status,
            message: profileErr?.message,
          });
        }

        const guruName = guruProfile?.nama || guruProfile?.username || "Guru";
        localStorage.setItem("token", authRes.data.jwt);
        localStorage.setItem("user", JSON.stringify(authRes.data.user));
        localStorage.setItem("userType", "guru");
        localStorage.setItem("guru", JSON.stringify(guruProfile));

        // Success Popup untuk Guru
        Swal.fire({
          title: "Login Berhasil!",
          text: `Selamat datang, Bapak/Ibu ${guruName}!`,
          icon: "success",
          confirmButtonText: "Lanjutkan",
          confirmButtonColor: "#16a34a",
          timer: 3000,
          timerProgressBar: true,
          draggable: true,
        }).then(() => {
          navigate("/dashboard-guru");
        });
      }
    } catch (err) {
      console.error(err);
      setError("Gagal masuk. Periksa kembali NIS/Email dan Password anda.");
      Swal.fire({
        title: "Login Gagal!",
        text: "Gagal masuk. Periksa kembali NIS/Email dan Password anda.",
        icon: "error",
        confirmButtonText: "Coba Lagi",
        confirmButtonColor: "#dc2626",
        draggable: true,
      });
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black to-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 opacity-20">
        <div className="absolute top-20 left-20 w-72 h-72 bg-blue-500 rounded-full mix-blend-multiply filter blur-xl animate-blob"></div>
        <div className="absolute top-40 right-20 w-72 h-72 bg-purple-500 rounded-full mix-blend-multiply filter blur-xl animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-8 left-40 w-72 h-72 bg-pink-500 rounded-full mix-blend-multiply filter blur-xl animate-blob animation-delay-4000"></div>
      </div>

      {/* Main Container dengan Layout Horizontal */}
      <div className="relative w-full max-w-6xl">
        {/* Card Container - Layout 2 Kolom */}
        <div className="bg-white/95 backdrop-blur-2xl rounded-3xl shadow-2xl overflow-hidden grid md:grid-cols-2 gap-0">
          
          {/* BAGIAN KIRI - Foto Sekolah Full Height */}
          <div className="relative overflow-hidden">
            <img 
              src={wira} 
              alt="Sekolah" 
              className="w-full h-full object-cover"
            />
          </div>

          {/* BAGIAN KANAN - Form Login */}
          <div className="p-8 flex flex-col justify-center">
            {/* Header Form */}
            <div className="mb-6">
              <div className="flex items-center justify-center mb-4">
                <img 
                  src={profilegif} 
                  alt="Profile" 
                  className="w-14 h-14 rounded-full "
                />
              </div>
              
              <h2 className="text-2xl font-bold text-gray-800 text-center mb-1">
                Selamat Datang
              </h2>
              <p className="text-gray-500 text-center text-sm">
                Masuk sebagai Siswa atau Guru
              </p>
            </div>

            {/* Login Type Selector */}
            <div className="mb-5">
              <div className="flex gap-3">
                <button
                  onClick={() => setLoginType("siswa")}
                  className={`flex-1 py-2.5 px-4 rounded-xl font-bold text-sm transition-all ${
                    loginType === "siswa"
                      ? "from-black to bg-gray-800 text-white shadow-lg "
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  <GraduationCap size={18} className="inline mr-2" />
                  Siswa
                </button>
                <button
                  onClick={() => setLoginType("guru")}
                  className={`flex-1 py-2.5 px-4 rounded-xl font-bold text-sm transition-all ${
                    loginType === "guru"
                      ? "from-black to bg-gray-800 text-white shadow-lg "
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  <BookOpen size={18} className="inline mr-2" />
                  Guru
                </button>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-5 p-3 bg-red-50 border-l-4 border-red-500 rounded-lg flex items-start gap-3 animate-shake">
                <AlertCircle
                  className="text-red-500 flex-shrink-0 mt-0.5"
                  size={18}
                />
                <div>
                  <p className="text-xs font-semibold text-red-800">
                    Login Gagal
                  </p>
                  <p className="text-xs text-red-600">{error}</p>
                </div>
              </div>
            )}

            {/* Form */}
            <form
              onSubmit={handleLogin}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5 flex items-center gap-2">
                  <UserCircle
                    size={14}
                    className={
                      loginType === "siswa" ? "text-blue-600" : "text-green-600"
                    }
                  />
                  {loginType === "siswa" ? "NIS Siswa" : "Email Guru"}
                </label>
                <input
                  type="text"
                  required
                  value={formData.identifier}
                  placeholder={
                    loginType === "siswa" ? "Masukkan NIS" : "Masukkan email"
                  }
                  className={`w-full px-3 py-2.5 text-sm border-2 border-gray-200 rounded-xl focus:ring-4 transition-all outline-none ${
                    loginType === "siswa"
                      ? "focus:border-blue-500 focus:ring-blue-100"
                      : "focus:border-green-500 focus:ring-green-100"
                  }`}
                  onChange={(e) =>
                    setFormData({ ...formData, identifier: e.target.value })
                  }
                  disabled={isLoading}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5 flex items-center gap-2">
                  <Lock
                    size={14}
                    className={
                      loginType === "siswa" ? "text-blue-600" : "text-green-600"
                    }
                  />
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={formData.password}
                  placeholder="Masukkan password"
                  className={`w-full px-3 py-2.5 text-sm border-2 border-gray-200 rounded-xl focus:ring-4 transition-all outline-none ${
                    loginType === "siswa"
                      ? "focus:border-blue-500 focus:ring-blue-100"
                      : "focus:border-green-500 focus:ring-green-100"
                  }`}
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                  disabled={isLoading}
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className={`group w-full bg-gradient-to-r ${
                  loginType === "siswa"
                    ? "from-black to-gray-600 hover:from-black hover:to-gray-700"
                    : "from-black to-gray-600 hover:from-black hover:to-gray-700"
                } disabled:from-gray-400 disabled:to-gray-500 text-white font-bold py-3 text-sm rounded-2xl transition-all shadow-lg hover:shadow-2xl transform hover:-translate-y-1 disabled:transform-none flex items-center justify-center gap-3 relative overflow-hidden`}
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-3 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Memproses...</span>
                  </>
                ) : (
                  <>
                    <span className="absolute inset-0 bg-white/20 transform -skew-x-12 -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></span>
                    <span className="relative">
                      {`Masuk sebagai ${loginType === "siswa" ? "Siswa" : "Guru"}`}
                    </span>
                    <ArrowRight
                      size={18}
                      className="relative transform group-hover:translate-x-2 transition-transform"
                    />
                  </>
                )}
              </button>
            </form>

            <div className="mt-5 text-center text-xs text-gray-600">
              Akun siswa dibuat oleh guru/admin melalui panel pengelolaan.
            </div>
          </div>
        </div>

        {/* Bottom info */}
        <div className="text-center mt-8 text-white text-sm">
          <p>© 2026 Suara Siswa • Transparansi • Akuntabilitas • Perubahan</p>
        </div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Space+Grotesk:wght@400;700&family=Crimson+Pro:wght@400;600&display=swap');
        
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
        
        @keyframes slide-in {
          from {
            opacity: 0;
            transform: translateX(40px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }

        @keyframes blob {
          0%, 100% {
            transform: translate(0, 0) scale(1);
          }
          33% {
            transform: translate(30px, -50px) scale(1.1);
          }
          66% {
            transform: translate(-20px, 20px) scale(0.9);
          }
        }
        
        .animate-fade-in {
          animation: fade-in 0.8s ease-out;
        }
        
        .animate-slide-in {
          animation: slide-in 0.8s ease-out 0.3s both;
        }

        .animate-shake {
          animation: shake 0.3s ease-in-out;
        }

        .animate-blob {
          animation: blob 7s infinite;
        }

        .animation-delay-2000 {
          animation-delay: 2s;
        }

        .animation-delay-4000 {
          animation-delay: 4s;
        }
      `}</style>
    </div>
  );
};

export default AuthPage;
