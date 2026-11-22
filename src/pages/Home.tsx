import Header from '../components/header';
import FormInput from '../components/form-input';
import BaseButton from '../components/base-button';
import { useState, useNavigate } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { toastComp } from '../components/toast/toast-comp';

export default function Home() {
  const { login, isLoading, error, user } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async () => {
    if (!username || !password) return;
    try {
      await login(username, password);
      navigate('/all/robots/');
    } catch (err) {
      // login already handles error display via error state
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
              <strong>به برنامه ي مدیریت ربات خوش آمدید</strong>
            </h1>
            <p>این وب سایت ربات های مختلفی برای سامانه های دانشگاه آزاد طراحی کرده است.</p>

            <form
              className="bg-white w-[80%] h-max rounded shadow text-black p-3 flex flex-col justify-center items-center gap-3"
            >
              <h2>
                <strong>برای استفاده از سامانه وارد حساب کاربری خود شويد</strong>
              </h2>

              <FormInput
                name="username"
                label="نام کاربري"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
              <FormInput
                name="password"
                label="كوريج"
                value={password}
                type="password"
                onChange={(e) => setPassword(e.target.value)}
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
            <p>Welcome, {user?.name || 'Guest'} </p>
          </div>
        </div>
    </>
  );
}