import React, { useState, useEffect } from 'react';
import { Layout, Menu, Typography, Spin } from 'antd';
import { 
  TeamOutlined, 
  ShareAltOutlined,
  MenuUnfoldOutlined,
  MenuFoldOutlined
} from '@ant-design/icons';
import HeroesPage from './pages/HeroesPage';
import GraphPage from './pages/GraphPage';
import { fetchHeroes, fetchRelations, fetchEvents, fetchObjects } from './services/api';

const { Header, Sider, Content } = Layout;
const { Title } = Typography;

type Page = 'heroes' | 'graph';

const App: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [currentPage, setCurrentPage] = useState<Page>('graph');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    heroes: 0,
    relations: 0,
    events: 0,
    objects: 0
  });

  useEffect(() => {
    const loadStats = async () => {
      try {
        const [heroes, relations, events, objects] = await Promise.all([
          fetchHeroes(),
          fetchRelations(),
          fetchEvents(),
          fetchObjects()
        ]);
        
        setStats({
          heroes: heroes.length,
          relations: relations.length,
          events: events.length,
          objects: objects.length
        });
      } catch (error) {
        console.error('Ошибка загрузки статистики:', error);
      } finally {
        setLoading(false);
      }
    };

    loadStats();
  }, []);

  const menuItems = [
    {
      key: 'graph',
      icon: <ShareAltOutlined />,
      label: 'Граф связей',
      onClick: () => setCurrentPage('graph')
    },
    {
      key: 'heroes',
      icon: <TeamOutlined />,
      label: 'Список героев',
      onClick: () => setCurrentPage('heroes')
    }
  ];

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <Spin size="large" tip="Загрузка приложения..." />
      </div>
    );
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider 
        collapsible 
        collapsed={collapsed} 
        onCollapse={setCollapsed}
        theme="dark"
        width={250}
      >
        <div style={{ height: 64, margin: 16, color: 'white', textAlign: 'center' }}>
          {!collapsed && <Title level={4} style={{ color: 'white', margin: 0 }}>День Отмены</Title>}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[currentPage]}
          items={menuItems}
        />
        
        {!collapsed && (
          <div style={{ 
            position: 'absolute', 
            bottom: 20, 
            left: 0, 
            right: 0, 
            padding: '0 16px',
            color: '#8c8c8c',
            fontSize: 12
          }}>
            <div>Героев: {stats.heroes}</div>
            <div>Связей: {stats.relations}</div>
            <div>Событий: {stats.events}</div>
            <div>Объектов: {stats.objects}</div>
          </div>
        )}
      </Sider>
      
      <Layout>
        <Header style={{ 
          padding: 0, 
          background: '#fff',
          display: 'flex',
          alignItems: 'center',
          boxShadow: '0 1px 4px rgba(0,0,0,0.1)'
        }}>
          {React.createElement(collapsed ? MenuUnfoldOutlined : MenuFoldOutlined, {
            className: 'trigger',
            onClick: () => setCollapsed(!collapsed),
            style: { fontSize: 18, marginLeft: 16, cursor: 'pointer' }
          })}
          <Title level={4} style={{ margin: '0 0 0 20px' }}>
            {currentPage === 'graph' ? 'Граф связей героев' : 'Список героев'}
          </Title>
        </Header>
        
        <Content style={{ margin: '24px 16px', padding: 24, background: '#fff', minHeight: 280 }}>
          {currentPage === 'graph' ? <GraphPage /> : <HeroesPage />}
        </Content>
      </Layout>
    </Layout>
  );
};

export default App;