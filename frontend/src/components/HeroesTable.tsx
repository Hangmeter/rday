import React from 'react';
import { Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Hero, SortField, SortOrder } from '../types/types';

interface HeroesTableProps {
  heroes: Hero[];
  loading: boolean;
  sortField: SortField;
  sortOrder: SortOrder;
  onSort: (field: SortField, order: SortOrder) => void;
  pagination: {
    current: number;
    pageSize: number;
    total: number;
    onChange: (page: number, pageSize: number) => void;
  };
}

const HeroesTable: React.FC<HeroesTableProps> = ({
  heroes,
  loading,
  sortField,
  sortOrder,
  onSort,
  pagination
}) => {
  // Функция для получения цвета статуса
  const getStatusColor = (status: string| undefined | null): string => {
    if (!status) return 'default'; // для undefined, null или пустой строки

    if (status.includes('Жив')) return 'green';
    if (status.includes('Умер')) return 'red';
    if (status.includes('Уничтожен')) return 'orange';
    return 'default';
  };

  // Функция для получения цвета роли
  const getRoleColor = (role: string | undefined | null): string => {
    if (!role) return 'default';

    switch (role) {
      case 'ИИ': return 'purple';
      case 'Политик': return 'gold';
      case 'Инженер': return 'blue';
      case 'Учёный': return 'cyan';
      case 'Клирик': return 'magenta';
      case 'Врач': return 'green';
      case 'Художник': return 'orange';
      case 'Солдат': return 'red';
      case 'Ребёнок': return 'pink';
      default: return 'default';
    }
  };

  const columns: ColumnsType<Hero> = [
    {
      title: 'Имя героя',
      dataIndex: 'name',
      key: 'name',
      sorter: true,
      sortOrder: sortField === 'name' ? sortOrder : undefined,
  
      render: (name?: string) => <strong>{name || 'Без имени'}</strong>
      // render: (text: string) => <strong>{text}</strong>
    },
    {
      title: 'Роль',
      dataIndex: 'role',
      key: 'role',
      sorter: true,
      sortOrder: sortField === 'role' ? sortOrder : undefined,
      render: (role: string) => (
        <Tag color={getRoleColor(role)}>{role}</Tag>
      )
    },
    {
      title: 'Статус',
      dataIndex: 'status',
      key: 'status',
      sorter: true,
      sortOrder: sortField === 'status' ? sortOrder : undefined,
      render: (status: string) => (
        <Tag color={getStatusColor(status)}>{status}</Tag>
      )
    },
    {
      title: 'Комментарий',
      dataIndex: 'comment',
      key: 'comment',
      sorter: true,
      sortOrder: sortField === 'comment' ? sortOrder : undefined,
      ellipsis: true
    }
  ];

  const handleTableChange = (_: any, __: any, sorter: any) => {
    if (sorter && sorter.field) {
      const order: SortOrder = sorter.order === 'ascend' ? 'ascend' : 'descend';
      onSort(sorter.field as SortField, order);
    }
  };

  return (
    <Table
      columns={columns}
      dataSource={heroes}
      rowKey="id"
      loading={loading}
      onChange={handleTableChange}
      pagination={{
        current: pagination.current,
        pageSize: pagination.pageSize,
        total: pagination.total,
        showSizeChanger: true,
        showQuickJumper: true,
        showTotal: (total, range) => 
          `${range[0]}-${range[1]} из ${total} записей`,
        onChange: pagination.onChange
      }}
    />
  );
};

export default HeroesTable;