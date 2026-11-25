import Header from '../components/header';
import { useState } from 'react';
import FormInput from '../components/form-input';
import BaseButton from '../components/base-button';

export default function Contact() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = async () => {
    // Placeholder for form submission
    console.log('Submitting contact form');
    setName('');
    setEmail('');
    setMessage('');
  };

  return (
    <>
      <Header />
      <div className="w-100 bg-photo">
        <div className="row-center relative w-100 h-[100vh] flex justify-center items-center p-2 z-10 text-white">
          <div className="w-1/2 h-[80%] flex flex-col justify-center items-center gap-3">
            <h1>
              <strong>تماس با ما</strong>
            </h1>
            <p>در این صفحه می‌توانید پیام خود را ارسال کنید.</p>

            <form className="bg-white w-[80%] h-max rounded shadow text-black p-3 flex flex-col justify-center items-center gap-3">
              <h2>
                <strong>برای ارتباط با ما</strong>
              </h2>

              <FormInput
                name="name"
                label="نام"
                value={name}
                onChange={(value) => setName(typeof value === 'string' ? value : '')}
              />
              <FormInput
                name="email"
                label="ایمیل"
                value={email}
                type="email"
                onChange={(value) => setEmail(typeof value === 'string' ? value : '')}
              />
              <FormInput
                name="message"
                label="پیام"
                value={message}
                type="text"
                rows={4}
                onChange={(value) => setMessage(typeof value === 'string' ? value : '')}
              />

              <BaseButton
                type="button"
                onClick={handleSubmit}
                children="ارسال"
              />
            </form>
          </div>
          <div className="w-1/2 h-[80%] flex justify-center items-center">
            <p>پیام‌رسانی برای ارتباط با کارشناسان ربات‌ها</p>
          </div>
        </div>
      </div>
    </>
  );
}
