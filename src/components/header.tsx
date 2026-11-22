import React, { useState, useContext } from 'react';
import { Download, HelpCircle } from 'lucide-react';
import Modal from './modal.tsx';
import { useAuth } from '../contexts/AuthContext';
import '../css/home.css'

export default function Header() {
  const { user, logout } = useAuth();
  const [openHelp, setOpenHelp] = useState(false);
  const [openDownload, setOpenDownload] = useState(false);

  const helpContent = (
    <div
      className="w-full max-h-64 p-4 overflow-y-auto text-center leading-relaxed">
      <p>
        اینجا متن راهنمای شما قرار می‌گیرد.
        هر چه متن طولانی باشد، این بخش اسکرول می‌شود
        و ظاهر تمیز خود را حفظ می‌کند.
      </p>
    </div>
  );

  const downloadContent = (
    <div className="w-full max-h-64 overflow-y-auto divide-y divide-gray-200 dark:divide-gray-800">
      <div className="flex items-center justify-between p-3 hover:bg-primary transition">
        <span className="">ورژن 1.1</span>
        <button className="p-2 hover:bg-white rounded-lg transition">
          <Download size={20}/>
        </button>
      </div>
      <div className="flex items-center justify-between p-3 hover:bg-primary transition">
        <span className="">ورژن 1.0</span>
        <button className="p-2 hover:bg-white rounded-lg transition">
          <Download size={20}/>
        </button>
      </div>
    </div>
  );

  return (
    <header className="w-full h-14 backdrop-blur-lg border-b flex items-center justify-between px-4">
      <div className="flex items-center gap-4">
        <button onClick={() => setOpenHelp(true)}
                className="p-2 hover:bg-primary hover:text-white rounded-xl transition">
          <HelpCircle size={22}/>
        </button>

        <Modal
          isOpen={openHelp}
          onClose={() => setOpenHelp(false)}
          header="راهنمای نرم افزار"
          content={helpContent}
        />

        <button onClick={() => setOpenDownload(true)}
                className="p-2 hover:bg-primary hover:text-white rounded-xl transition">
          <Download size={22}/>
        </button>

        <Modal
          isOpen={openDownload}
          onClose={() => setOpenDownload(false)}
          header="دانلود برنامه"
          content={downloadContent}
        />

        {user && (
          <button onClick={logout}
                  className="p-2 hover:bg-primary hover:text-white rounded-xl transition">
            خروج
          </button>
        )}
      </div>

      <div className="flex items-center">
        <img
          src="/src/assets/logo.png"
          alt="Logo"
          className="h-8 w-auto select-none"
        />
      </div>
    </header>
  );
}