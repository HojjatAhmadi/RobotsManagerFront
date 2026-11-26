// src/pages/Home.tsx
import Header from '../components/header';
import FormInput from '../components/form-input';
import BaseButton from '../components/base-button';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function Home() {
  const { user, login, isLoading, error } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async (
      event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    if (!username || !password) {
      alert('لطفاً نام کاربری و کلمه عبور را وارد کنید');
      return;
    }
    try {
      await login(username, password);
      navigate('/all/robots/');
    } catch (err) {
      alert(`Login failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  return (
    <>
      <Header />
      <div className="w-100 bg-photo">
        <div className="bkdrop z-0"></div>
        <div className="row-center relative w-100 h-[100vh] flex justify-center items-center p-2 z-10 text-white">
          <div className="w-1/2 h-[80%] flex flex-col justify-center items-center gap-3">
            <h1>
              <strong>به برنامه‌ی مدیریت ربات خوش آمدید</strong>
            </h1>
            <p>این وب‌ sites ربات‌های مختلفی برای سامانه‌های دانشگاه آزاد طراحی شده است.</p>

            <form className="bg-white w-[80%] h-max rounded shadow text-black p-3 flex flex-col justify-center items-center gap-3">
              <h2>
                <strong>برای استفاده از سامانه وارد حساب کاربری خود شوید</strong>
              </h2>

              <FormInput
                name="username"
                label="نام کاربری"
                value={username}
                onChange={(value) => setUsername(typeof value === 'string' ? value : '')}
              />
              <FormInput
                name="password"
                label="کلمه عبور"
                value={password}
                type="password"
                onChange={(value) => setPassword(typeof value === 'string' ? value : '')}
              />

              <BaseButton
                isLoading={isLoading}
                onClick={handleLogin}
                children="ورود"
              />

              {error && <div className="error-message">{error}</div>}
            </form>
          </div>
          <div className="w-1/2 h-[80%] flex justify-center items-center">
            <p>Welcome, {(user?.name as string) || 'Guest'} </p>
          </div>
        </div>
      </div>
    </>
  );
}