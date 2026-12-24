import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Hai font chính nằm sẵn trong app, không phụ thuộc Google Fonts: Noto Sans KR
// cho giao diện, Gowun Batang cho trang giấy. Mỗi font chia thành nhiều tệp nhỏ
// theo unicode-range nên trình duyệt chỉ tải phần chữ có trên trang.
import '@fontsource-variable/noto-sans-kr'
import '@fontsource/gowun-batang/400.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
