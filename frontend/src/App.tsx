import React, { useEffect, useState } from 'react';
import { Layout, Typography, Card, Statistic, Row, Col, Spin } from 'antd';
import { TeamOutlined, LinkOutlined, CalendarOutlined, GiftOutlined } from '@ant-design/icons';
import GraphVisualization from './components/GraphVisualization';  // исправлено!
import { fetchHeroes, fetchRelations, fetchEvents, fetchObjects } from './services/api';

const { Header, Content, Sider } = Layout;
const { Title, Text } = Typography;

interface Stats {
  heroes: number;
  relations: number;
  events: number;
  objects: number;
}

const App: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<Stats>({ heroes: 0, relations: 0, events: 0, objects: 0 });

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

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <Spin size="large" tip="Загрузка вселенной..." />
      </div>
    );
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ background: '#001529', padding: '0 20px' }}>
        <Title level={3} style={{ color: 'white', margin: '16px 0' }}>
          🌐 День Отмены — Граф связей
        </Title>
      </Header>
      
      <Layout>
        <Sider width={300} theme="light" style={{ padding: '20px', background: '#fff' }}>
          <Title level={4}>Статистика</Title>
          <Row gutter={[16, 16]}>
            <Col span={24}>
              <Card size="small">
                <Statistic 
                  title="Герои" 
                  value={stats.heroes} 
                  prefix={<TeamOutlined />}
                  valueStyle={{ color: '#ffaa00' }}
                />
              </Card>
            </Col>
            <Col span={24}>
              <Card size="small">
                <Statistic 
                  title="Связи" 
                  value={stats.relations} 
                  prefix={<LinkOutlined />}
                  valueStyle={{ color: '#1890ff' }}
                />
              </Card>
            </Col>
            <Col span={24}>
              <Card size="small">
                <Statistic 
                  title="События" 
                  value={stats.events} 
                  prefix={<CalendarOutlined />}
                  valueStyle={{ color: '#52c41a' }}
                />
              </Card>
            </Col>
            <Col span={24}>
              <Card size="small">
                <Statistic 
                  title="Объекты" 
                  value={stats.objects} 
                  prefix={<GiftOutlined />}
                  valueStyle={{ color: '#eb2f96' }}
                />
              </Card>
            </Col>
          </Row>
          
          <div style={{ marginTop: '30px' }}>
            <Title level={5}>Легенда</Title>
            <div style={{ marginBottom: '8px' }}>
              <span style={{ display: 'inline-block', width: '12px', height: '12px', background: '#ffaa00', borderRadius: '50%', marginRight: '8px' }}></span>
              Люди
            </div>
            <div style={{ marginBottom: '8px' }}>
              <span style={{ display: 'inline-block', width: '12px', height: '12px', background: '#66ccff', borderRadius: '50%', marginRight: '8px' }}></span>
              Искусственный интеллект
            </div>
            <div style={{ marginBottom: '8px' }}>
              <span style={{ display: 'inline-block', width: '12px', height: '12px', background: '#ff66aa', borderRadius: '50%', marginRight: '8px' }}></span>
              Объекты
            </div>
            <div style={{ marginBottom: '8px' }}>
              <span style={{ display: 'inline-block', width: '12px', height: '12px', background: '#88cc88', borderRadius: '50%', marginRight: '8px' }}></span>
              События
            </div>
          </div>
        </Sider>
        
        <Content style={{ padding: '20px', background: '#f0f2f5' }}>
          <Card title="Визуализация связей" bordered={false}>
            <div style={{ height: 'calc(100vh - 200px)' }}>
              <GraphVisualization />
            </div>
          </Card>
        </Content>
      </Layout>
    </Layout>
  );
};

export default App;