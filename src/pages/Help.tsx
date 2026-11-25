import Header from '../components/header';

export default function Help() {
  return (
    <>
      <Header />
      <div className="w-100 bg-photo">
        <div className="row-center relative w-100 h-[100vh] flex justify-center items-center p-2 z-10 text-white">
          <div className="w-1/2 h-[80%] flex flex-col justify-center items-center gap-3">
            <h1>
              <strong>راهنما</strong>
            </h1>
            <p>این صفحهٔ راهنمأی سادهٔ است برای کمک به کاربران در استفاده از برنامه.</p>
            <p>از این صفحه می‌توانید در مورد ویژگی‌های اصلی برنامه و نحوهٔ استفاده از آن‌ها بیاموز شوید.</p>
          </div>
          <div className="w-1/2 h-[80%] flex justify-center items-center">
            <p>v1.0 - Robot Manager Frontend</p>
          </div>
        </div>
      </div>
    </>
  );
}