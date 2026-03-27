import { ConfigProvider, theme, Spin } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import { Routes, Route } from 'react-router-dom';
import { AppProviders, useAuth } from '@/store';
import MainLayout from '@/layouts/MainLayout';
import LoginPage from '@/components/LoginPage';
import PublicViewPage from '@/pages/PublicViewPage';

function AdminContent() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', background: '#0a1628' }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return <MainLayout />;
}

function AdminApp() {
  return (
    <AppProviders>
      <AdminContent />
    </AppProviders>
  );
}

const themeConfig = {
  algorithm: theme.darkAlgorithm,
  token: {
    colorPrimary: '#4A9EFF',
    colorBgBase: '#0a1628',
    colorBgContainer: '#132744',
    colorBgElevated: '#1a2a4a',
    colorBgLayout: '#0a1628',
    colorText: '#E8EAED',
    colorTextSecondary: '#8B9DC3',
    colorBorder: '#1e3a5f',
    colorBorderSecondary: '#162d4a',
    borderRadius: 8,
    fontFamily: "'Inter', 'Noto Sans SC', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  },
  components: {
    Input: {
      colorBgContainer: '#0d1f3c',
      colorBorder: '#1e3a5f',
      activeBorderColor: '#4A9EFF',
    },
    Modal: {
      contentBg: '#132744',
      headerBg: '#132744',
      titleColor: '#E8EAED',
    },
    List: {
      colorBorder: 'transparent',
      colorSplit: 'transparent',
    },
    Button: {
      primaryColor: '#ffffff',
    },
    Popconfirm: {
      colorBgElevated: '#1a2a4a',
    },
  },
};

function App() {
  return (
    <ConfigProvider locale={zhCN} theme={themeConfig}>
      <Routes>
        <Route path="/" element={<PublicViewPage />} />
        <Route path="/admin" element={<AdminApp />} />
      </Routes>
    </ConfigProvider>
  );
}

export default App;
