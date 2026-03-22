import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Input, Space, Button, Row, Col, Statistic, message } from 'antd';
import { SearchOutlined, FilterOutlined } from '@ant-design/icons';
import HeroesTable from '../components/HeroesTable';
import HeroCard from '../components/HeroCard';
import FilterModal from '../components/FilterModal';
import { fetchHeroes, updateHero, fetchRoles, fetchStatuses } from '../services/api';
import { Hero, HeroesFilter, SortField, SortOrder, Pagination } from '../types/types';

const { Search } = Input;

const HeroesPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [allHeroes, setAllHeroes] = useState<Hero[]>([]);
  const [filteredHeroes, setFilteredHeroes] = useState<Hero[]>([]);
  const [displayedHeroes, setDisplayedHeroes] = useState<Hero[]>([]);
  
  // Состояния для карточки героя
  const [selectedHero, setSelectedHero] = useState<Hero | null>(null);
  const [heroCardVisible, setHeroCardVisible] = useState(false);
 
  
  // Состояния для фильтрации и сортировки
  const [searchText, setSearchText] = useState('');
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [activeFilter, setActiveFilter] = useState<HeroesFilter>({});
  
  // Состояния для сортировки
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortOrder, setSortOrder] = useState<SortOrder>('ascend');
  
  // Состояния для пагинации
  const [pagination, setPagination] = useState<Pagination>({
    current: 1,
    pageSize: 10,
    total: 0
  });

  // Получение списка ролей и статусов для фильтра
  const roles = useMemo(() => 
    Array.from(new Set(allHeroes.map(h => h.role))).sort(),
    [allHeroes]
  );

  const statuses = useMemo(() => {
  const uniqueStatuses = Array.from(new Set(allHeroes.map(h => h.status).filter(Boolean)));
  
  // Если статусов нет, используем резервный список
  if (uniqueStatuses.length === 0) {
    return ['Жив', 'Умер', 'Уничтожен', 'Неизвестно', 'Жив, в доме престарелых', 'Жив, в чулане', 'Судьба неизвестна'];
  }
  
  return uniqueStatuses.sort();
}, [allHeroes]);

  // const statuses = useMemo(() => 
  //   Array.from(new Set(allHeroes.map(h => h.status))).sort(),
  //   [allHeroes]
  // );

  // Загрузка данных
  useEffect(() => {
    const loadHeroes = async () => {
      try {
        setLoading(true);
        const data = await fetchHeroes();
        setAllHeroes(data);
      } catch (error) {
        console.error('Ошибка загрузки героев:', error);
        message.error('Не удалось загрузить список героев');
      } finally {
        setLoading(false);
      }
    };
    loadHeroes();
  }, []);

  // Функция фильтрации
  const applyFilters = useCallback((
    heroes: Hero[], 
    search: string, 
    filter: HeroesFilter
  ): Hero[] => {
    return heroes.filter(hero => {
      // Поиск по тексту
      if (search) {
        const searchLower = search.toLowerCase();
        const fullName = [hero.surname, hero.name, hero.patronymic]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        const nameMatch = fullName.includes(searchLower);
        const commentMatch = hero.comment?.toLowerCase().includes(searchLower);
        if (!nameMatch && !commentMatch) return false;
      }

      // Фильтр по герою
      if (filter.heroId && hero.id !== filter.heroId) return false;

      // Фильтр по роли
      if (filter.role && hero.role !== filter.role) return false;

      // Фильтр по статусу
      if (filter.status && hero.status !== filter.status) return false;

      return true;
    });
  }, []);

  // Функция сортировки
  const sortHeroes = useCallback((
    heroes: Hero[],
    field: SortField,
    order: SortOrder
  ): Hero[] => {
    return [...heroes].sort((a, b) => {
      let aValue = '';
      let bValue = '';
      
      if (field === 'name') {
        // Для имени сортируем по полному имени
        aValue = [a.surname, a.name, a.patronymic].filter(Boolean).join(' ').toLowerCase();
        bValue = [b.surname, b.name, b.patronymic].filter(Boolean).join(' ').toLowerCase();
      } else {
        aValue = (a[field] || '').toString().toLowerCase();
        bValue = (b[field] || '').toString().toLowerCase();
      }
      
      if (aValue < bValue) return order === 'ascend' ? -1 : 1;
      if (aValue > bValue) return order === 'ascend' ? 1 : -1;
      return 0;
    });
  }, []);

  // Применение всех фильтров и сортировки
  useEffect(() => {
    if (!allHeroes.length) return;

    // Сначала фильтруем
    const filtered = applyFilters(allHeroes, searchText, activeFilter);
    setFilteredHeroes(filtered);
    
    // Затем сортируем
    const sorted = sortHeroes(filtered, sortField, sortOrder);
    
    // Применяем пагинацию
    const start = (pagination.current - 1) * pagination.pageSize;
    const paginated = sorted.slice(start, start + pagination.pageSize);
    
    setDisplayedHeroes(paginated);
    setPagination(prev => ({ ...prev, total: filtered.length }));
  }, [allHeroes, searchText, activeFilter, sortField, sortOrder, pagination.current, pagination.pageSize, applyFilters, sortHeroes]);

  // Обработчики
  const handleSearch = (value: string) => {
    setSearchText(value);
    setPagination(prev => ({ ...prev, current: 1 }));
  };

  const handleFilterApply = (filter: HeroesFilter) => {
    setActiveFilter(filter);
    setPagination(prev => ({ ...prev, current: 1 }));
  };

  const handleSort = (field: SortField, order: SortOrder) => {
    setSortField(field);
    setSortOrder(order);
  };

  const handlePageChange = (page: number, pageSize?: number) => {
    setPagination(prev => ({
      ...prev,
      current: page,
      pageSize: pageSize || prev.pageSize
    }));
  };

  const handleClearFilters = () => {
    setSearchText('');
    setActiveFilter({});
    setPagination(prev => ({ ...prev, current: 1 }));
  };

  // Обработчики для карточки героя
  const handleRowClick = (hero: Hero) => {
    setSelectedHero(hero);
    setHeroCardVisible(true);
  };

  const handleHeroSave = async (updatedHero: Hero) => {
    try {
      // Отправляем изменения на сервер
      const savedHero = await updateHero(updatedHero);
      
      // Обновляем локальное состояние
      setAllHeroes(prev => 
        prev.map(h => h.id === savedHero.id ? savedHero : h)
      );
      
      // Если выбранный герой был изменён, обновляем и его
      if (selectedHero?.id === savedHero.id) {
        setSelectedHero(savedHero);
      }
      
      message.success('Данные героя успешно сохранены');
    } catch (error) {
      console.error('Ошибка сохранения:', error);
      message.error('Не удалось сохранить данные героя');
      throw error; // Пробрасываем ошибку для обработки в карточке
    }
  };

  const handleHeroCardClose = () => {
    setHeroCardVisible(false);
    setSelectedHero(null);
  };

  // Получение активных фильтров для отображения
  const getActiveFiltersCount = useCallback((): number => {
    return Object.values(activeFilter).filter(v => v !== undefined && v !== '').length;
  }, [activeFilter]);

  return (
    <div>
      {/* Верхняя панель инструментов */}
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col flex="auto">
          <Search
            placeholder="Поиск по имени или комментарию"
            allowClear
            enterButton={<SearchOutlined />}
            onSearch={handleSearch}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
        </Col>
        <Col>
          <Button
            type={getActiveFiltersCount() > 0 ? 'primary' : 'default'}
            icon={<FilterOutlined />}
            onClick={() => setFilterModalVisible(true)}
          >
            Фильтр {getActiveFiltersCount() > 0 && `(${getActiveFiltersCount()})`}
          </Button>
        </Col>
        {(searchText || getActiveFiltersCount() > 0) && (
          <Col>
            <Button onClick={handleClearFilters}>
              Сбросить всё
            </Button>
          </Col>
        )}
      </Row>

      {/* Статистика */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={8}>
          <Statistic 
            title="Всего записей" 
            value={filteredHeroes.length} 
            suffix={`из ${allHeroes.length}`}
          />
        </Col>
        <Col span={8}>
          <Statistic 
            title="На странице" 
            value={displayedHeroes.length} 
          />
        </Col>
        <Col span={8}>
          <Statistic 
            title="Активных фильтров" 
            value={getActiveFiltersCount()} 
          />
        </Col>
      </Row>

      {/* Таблица героев */}
      <HeroesTable
        heroes={displayedHeroes}
        loading={loading}
        sortField={sortField}
        sortOrder={sortOrder}
        onSort={handleSort}
        onRowClick={handleRowClick}
        pagination={{
          current: pagination.current,
          pageSize: pagination.pageSize,
          total: pagination.total,
          onChange: handlePageChange
        }}
      />

      {/* Модальное окно фильтра */}
      <FilterModal
        visible={filterModalVisible}
        onClose={() => setFilterModalVisible(false)}
        onApply={handleFilterApply}
        heroes={allHeroes}
        roles={roles}
        statuses={statuses}
        initialFilter={activeFilter}
      />

      {/* Карточка героя */}
      <HeroCard
        visible={heroCardVisible}
        hero={selectedHero}
        roles={roles}
        statuses={statuses}
        onClose={handleHeroCardClose}
        onSave={handleHeroSave}
      />
    </div>
  );
};

export default HeroesPage;