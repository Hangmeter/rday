import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as d3 from 'd3';
import { Card, Spin, Alert, Select, Slider, Button, Space, Typography, Tooltip, Badge } from 'antd';
import { ReloadOutlined, FilterOutlined, ClearOutlined } from '@ant-design/icons';
import { 
  fetchHeroes, 
  fetchRelations, 
  fetchEvents, 
  fetchObjects 
} from '../services/api';
import type { Hero, Relation, Event, Object as GraphObject } from '../services/api';

// остальной код...


const { Title, Text } = Typography;
const { Option } = Select;

// Типы данных для графа
interface GraphNode extends d3.SimulationNodeDatum {
  id: string;
  name: string;
  type: 'hero' | 'object' | 'event';
  group: 'hero' | 'ai' | 'object' | 'event';
  role?: string;
  x?: number;
  y?: number;
}

interface GraphLink extends d3.SimulationLinkDatum<GraphNode> {
  source: string | GraphNode;
  target: string | GraphNode;
  type: string;
  reason?: string;
  novella?: string;
  year?: number;
  isObjectLink: boolean;
  mediatorId?: string;
}

interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

// Константы цветов
const COLORS = {
  hero: '#ffaa00',
  ai: '#66ccff',
  object: '#ff66aa',
  event: '#88cc88',
  objectLink: '#ffaa66',
  linkDefault: '#666'
} as const;

// Типы фильтров
interface Filters {
  role: string;
  novella: string;
  year: number;
}

const GraphVisualization: React.FC = () => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [heroes, setHeroes] = useState<Hero[]>([]);
  const [relations, setRelations] = useState<Relation[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [objects, setObjects] = useState<GraphObject[]>([]);
  const [filters, setFilters] = useState<Filters>({
    role: 'all',
    novella: 'all',
    year: 2015
  });
  const [simulation, setSimulation] = useState<d3.Simulation<GraphNode, GraphLink> | null>(null);

  // Загрузка данных
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [heroesData, relationsData, eventsData, objectsData] = await Promise.all([
          fetchHeroes(),
          fetchRelations(),
          fetchEvents(),
          fetchObjects()
        ]);
        
        setHeroes(heroesData);
        setRelations(relationsData);
        setEvents(eventsData);
        setObjects(objectsData);
        setError(null);
      } catch (err) {
        setError('Ошибка загрузки данных. Проверьте подключение к серверу.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // Фильтрация данных
  const filterData = useCallback((): GraphData => {
    // Фильтруем связи по году
    let filteredRelations = relations.filter(r => 
      !r.relation_year || r.relation_year >= filters.year
    );

    // Фильтруем по новелле
    if (filters.novella !== 'all') {
      filteredRelations = filteredRelations.filter(r => 
        r.novella && r.novella.includes(filters.novella)
      );
    }

    // Собираем активные ID героев
    const activeHeroIds = new Set<string>();
    filteredRelations.forEach(r => {
      activeHeroIds.add(r.subject1_id);
      activeHeroIds.add(r.subject2_id);
    });

    // Фильтруем героев
    let filteredHeroes = heroes.filter(h => activeHeroIds.has(h.id));

    if (filters.role !== 'all') {
      filteredHeroes = filteredHeroes.filter(h => h.role === filters.role);
    }

    const nodes: GraphNode[] = [];
    const nodeMap = new Map<string, GraphNode>();

    // Добавляем героев
    filteredHeroes.forEach(h => {
      const isAI = h.role === 'ИИ';
      const node: GraphNode = {
        id: h.id,
        name: h.name,
        type: 'hero',
        group: isAI ? 'ai' : 'hero',
        role: h.role
      };
      nodes.push(node);
      nodeMap.set(h.id, node);
    });

    // Добавляем объекты, если они есть в связях
    objects.forEach(obj => {
      const hasObjectLinks = filteredRelations.some(r => r.mediator_id === obj.id);
      if (hasObjectLinks && !nodeMap.has(obj.id)) {
        const node: GraphNode = {
          id: obj.id,
          name: obj.name,
          type: 'object',
          group: 'object',
          role: 'Объект'
        };
        nodes.push(node);
        nodeMap.set(obj.id, node);
      }
    });

    // Создаем связи
    const links: GraphLink[] = [];
    filteredRelations.forEach(r => {
      if (nodeMap.has(r.subject1_id) && nodeMap.has(r.subject2_id)) {
        const isObjectLink = !!r.mediator_id && objects.some(obj => obj.id === r.mediator_id);
        
        links.push({
          source: r.subject1_id,
          target: r.subject2_id,
          type: r.relation_type,
          reason: r.reason,
          novella: r.novella,
          year: r.relation_year,
          isObjectLink,
          mediatorId: r.mediator_id
        });
      }
    });

    return { nodes, links };
  }, [heroes, relations, events, objects, filters]);

  // Отрисовка графа
  const renderGraph = useCallback(() => {
    if (!svgRef.current) return;

    const { nodes, links } = filterData();

    if (nodes.length === 0) {
      d3.select(svgRef.current).selectAll('*').remove();
      return;
    }

    const width = svgRef.current.clientWidth;
    const height = svgRef.current.clientHeight;

    // Очищаем SVG
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    // Создаем группу для зума
    const g = svg.append('g');

    // Добавляем зум
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
      });

    svg.call(zoom);

    // Создаем simulation
    const newSimulation = d3.forceSimulation<GraphNode>(nodes)
      .force('link', d3.forceLink<GraphNode, GraphLink>(links).id(d => d.id).distance(150))
      .force('charge', d3.forceManyBody().strength(-400))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collide', d3.forceCollide(50));

    setSimulation(newSimulation);

    // Рисуем связи
    const link = g.append('g')
      .selectAll<SVGLineElement, GraphLink>('line')
      .data(links)
      .enter()
      .append('line')
      .attr('stroke', d => d.isObjectLink ? COLORS.objectLink : COLORS.linkDefault)
      .attr('stroke-width', d => d.isObjectLink ? 2 : 1.5)
      .attr('stroke-opacity', 0.7)
      .attr('stroke-dasharray', d => {
        if (d.isObjectLink) return '10,5';
        if (d.type === 'Событие') return '5,5';
        return 'none';
      });

    // Добавляем маркеры для связей через объекты
    const linkMarkers = g.append('g')
      .selectAll<SVGCircleElement, GraphLink>('circle')
      .data(links.filter(l => l.isObjectLink))
      .enter()
      .append('circle')
      .attr('r', 4)
      .attr('fill', COLORS.objectLink)
      .attr('stroke', '#fff')
      .attr('stroke-width', 1);

    // Рисуем узлы
    const node = g.append('g')
      .selectAll<SVGCircleElement, GraphNode>('circle')
      .data(nodes)
      .enter()
      .append('circle')
      .attr('r', d => {
        if (d.group === 'ai') return 12;
        if (d.type === 'object') return 8;
        return 10;
      })
      .attr('fill', d => {
        if (d.type === 'object') return COLORS.object;
        if (d.group === 'ai') return COLORS.ai;
        return COLORS.hero;
      })
      .attr('stroke', '#fff')
      .attr('stroke-width', 1.5)
      .style('cursor', 'pointer')
      .on('mouseover', function(event, d) {
        d3.select(this).attr('stroke', COLORS.hero).attr('stroke-width', 3);
        showTooltip(event, d);
      })
      .on('mouseout', function() {
        d3.select(this).attr('stroke', '#fff').attr('stroke-width', 1.5);
        hideTooltip();
      })
      .call(d3.drag<SVGCircleElement, GraphNode>()
        .on('start', (event, d) => {
          if (!event.active) newSimulation.alphaTarget(0.3).restart();
          d.fx = d.x;
          d.fy = d.y;
        })
        .on('drag', (event, d) => {
          d.fx = event.x;
          d.fy = event.y;
        })
        .on('end', (event, d) => {
          if (!event.active) newSimulation.alphaTarget(0);
          d.fx = null;
          d.fy = null;
        }));

    // Подписи узлов
    const label = g.append('g')
      .selectAll<SVGTextElement, GraphNode>('text')
      .data(nodes)
      .enter()
      .append('text')
      .text(d => d.name.length > 20 ? d.name.slice(0, 18) + '...' : d.name)
      .attr('font-size', d => d.type === 'object' ? '9px' : '10px')
      .attr('fill', '#fff')
      .attr('text-anchor', 'middle')
      .attr('dy', d => d.type === 'object' ? -12 : -15)
      .style('pointer-events', 'none')
      .style('text-shadow', '1px 1px 2px #000');

    // Функция обновления позиций маркеров
    const updateLinkMarkers = () => {
      linkMarkers.each(function(d) {
        const source = typeof d.source === 'string' 
          ? nodes.find(n => n.id === d.source)
          : d.source;
        const target = typeof d.target === 'string'
          ? nodes.find(n => n.id === d.target)
          : d.target;

        if (source && target && source.x && target.x && source.y && target.y) {
          d3.select(this)
            .attr('cx', (source.x + target.x) / 2)
            .attr('cy', (source.y + target.y) / 2);
        }
      });
    };

    // Обновление позиций при тиках
    newSimulation.on('tick', () => {
      link
        .attr('x1', d => {
          const source = typeof d.source === 'string' ? nodes.find(n => n.id === d.source) : d.source;
          return source?.x || 0;
        })
        .attr('y1', d => {
          const source = typeof d.source === 'string' ? nodes.find(n => n.id === d.source) : d.source;
          return source?.y || 0;
        })
        .attr('x2', d => {
          const target = typeof d.target === 'string' ? nodes.find(n => n.id === d.target) : d.target;
          return target?.x || 0;
        })
        .attr('y2', d => {
          const target = typeof d.target === 'string' ? nodes.find(n => n.id === d.target) : d.target;
          return target?.y || 0;
        });

      node
        .attr('cx', d => d.x || 0)
        .attr('cy', d => d.y || 0);

      label
        .attr('x', d => d.x || 0)
        .attr('y', d => d.y || 0);

      updateLinkMarkers();
    });

    // Функции для тултипа
    function showTooltip(event: MouseEvent, d: GraphNode) {
      const tooltip = d3.select('#graph-tooltip');
      
      let html = `<div class="tooltip-title">${d.name}</div>`;
      html += `<div class="tooltip-row"><span class="tooltip-label">Тип:</span><span class="tooltip-value">${d.role || d.type}</span></div>`;

      if (d.type === 'object') {
        const objData = objects.find(o => o.id === d.id);
        if (objData) {
          html += `<div class="tooltip-row"><span class="tooltip-label">Судьба:</span><span class="tooltip-value">${objData.fate || '—'}</span></div>`;
        }
      }

      const nodeLinks = relations.filter(r => 
        r.subject1_id === d.id || r.subject2_id === d.id
      );

      if (nodeLinks.length > 0) {
        html += `<div style="margin-top:10px;"><b>Связи:</b></div>`;
        nodeLinks.slice(0, 5).forEach(r => {
          const otherId = r.subject1_id === d.id ? r.subject2_id : r.subject1_id;
          const other = heroes.find(h => h.id === otherId);
          if (other) {
            const isObjectLink = r.mediator_id && objects.some(obj => obj.id === r.mediator_id);
            const linkSymbol = isObjectLink ? '⭕' : '•';
            html += `<div style="font-size:12px; margin-top:5px;">${linkSymbol} ${other.name} (${r.relation_type})</div>`;
          }
        });
        if (nodeLinks.length > 5) {
          html += `<div style="font-size:11px; color:#aaa;">...и ещё ${nodeLinks.length - 5}</div>`;
        }
      }

      tooltip.html(html)
        .style('display', 'block')
        .style('left', (event.pageX + 20) + 'px')
        .style('top', (event.pageY - 20) + 'px');
    }

    function hideTooltip() {
      d3.select('#graph-tooltip').style('display', 'none');
    }

  }, [filterData, heroes, objects, relations]);

  // Перерисовка при изменении данных или фильтров
  useEffect(() => {
    if (!loading && !error) {
      renderGraph();
    }
  }, [loading, error, renderGraph]);

  // Обновление при изменении размеров окна
  useEffect(() => {
    const handleResize = () => {
      if (simulation) {
        simulation.stop();
        renderGraph();
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [simulation, renderGraph]);

  // Очистка simulation при размонтировании
  useEffect(() => {
    return () => {
      if (simulation) {
        simulation.stop();
      }
    };
  }, [simulation]);

  const handleFilterChange = (key: keyof Filters, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const resetFilters = () => {
    setFilters({
      role: 'all',
      novella: 'all',
      year: 2015
    });
  };

  if (loading) {
    return (
      <Card>
        <div style={{ textAlign: 'center', padding: '50px' }}>
          <Spin size="large" tip="Загрузка графа связей..." />
        </div>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <Alert
          message="Ошибка"
          description={error}
          type="error"
          showIcon
          action={
            <Button size="small" danger onClick={() => window.location.reload()}>
              Повторить
            </Button>
          }
        />
      </Card>
    );
  }

  return (
    <Card
      title={
        <Space>
          <FilterOutlined />
          <span>Визуализация связей</span>
        </Space>
      }
      extra={
        <Space>
          <Button icon={<ReloadOutlined />} onClick={renderGraph}>
            Обновить
          </Button>
          <Button icon={<ClearOutlined />} onClick={resetFilters}>
            Сбросить фильтры
          </Button>
        </Space>
      }
    >
      <div style={{ marginBottom: 16 }}>
        <Space wrap size="middle">
          <div>
            <Text strong>Роль героя:</Text>
            <Select
              value={filters.role}
              onChange={v => handleFilterChange('role', v)}
              style={{ width: 150, marginLeft: 8 }}
            >
              <Option value="all">Все</Option>
              <Option value="Политик">Политики</Option>
              <Option value="Инженер">Инженеры</Option>
              <Option value="Учёный">Учёные</Option>
              <Option value="Клирик">Клирики</Option>
              <Option value="Врач">Врачи</Option>
              <Option value="Художник">Художники</Option>
              <Option value="Солдат">Солдаты</Option>
              <Option value="Ребёнок">Дети</Option>
              <Option value="Рабочий">Рабочие</Option>
              <Option value="ИИ">Искусственный интеллект</Option>
            </Select>
          </div>

          <div>
            <Text strong>Новелла:</Text>
            <Select
              value={filters.novella}
              onChange={v => handleFilterChange('novella', v)}
              style={{ width: 150, marginLeft: 8 }}
            >
              <Option value="all">Все новеллы</Option>
              <Option value="Политик">Политик</Option>
              <Option value="Инженер">Инженер</Option>
              <Option value="Учёный">Учёный</Option>
              <Option value="Клирик">Клирик</Option>
              <Option value="Врач">Врач</Option>
              <Option value="Художник">Художник</Option>
              <Option value="Солдат">Солдат</Option>
              <Option value="Наблюдатель">Наблюдатель</Option>
              <Option value="Дети">Дети</Option>
            </Select>
          </div>

          <div style={{ width: 300 }}>
            <Text strong>Год с: {filters.year}</Text>
            <Slider
              min={2015}
              max={2035}
              value={filters.year}
              onChange={v => handleFilterChange('year', v)}
            />
          </div>
        </Space>
      </div>

      <div style={{ marginBottom: 16 }}>
        <Space wrap size="large">
          <Badge color={COLORS.hero} text="Люди" />
          <Badge color={COLORS.ai} text="Искусственный интеллект" />
          <Badge color={COLORS.object} text="Объекты" />
          <Badge color={COLORS.event} text="События" />
          <Badge color={COLORS.objectLink} text="Связь через объект" />
        </Space>
      </div>

      <div style={{ height: '600px', border: '1px solid #f0f0f0', borderRadius: '4px', background: '#111' }}>
        <svg
          ref={svgRef}
          width="100%"
          height="100%"
          style={{ display: 'block' }}
        />
      </div>

      <div id="graph-tooltip" style={{
        position: 'absolute',
        display: 'none',
        background: 'rgba(30, 30, 30, 0.95)',
        border: '1px solid #555',
        borderRadius: '6px',
        padding: '12px',
        color: 'white',
        fontSize: '14px',
        maxWidth: '300px',
        pointerEvents: 'none',
        boxShadow: '0 4px 15px rgba(0,0,0,0.7)',
        zIndex: 1000,
        backdropFilter: 'blur(3px)'
      }} />
    </Card>
  );
};

export default GraphVisualization;