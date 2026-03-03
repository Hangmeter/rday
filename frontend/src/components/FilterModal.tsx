import React, { useState, useEffect } from 'react';
import { Modal, Select, Button, Space, Form } from 'antd';
import { FilterOutlined, ClearOutlined } from '@ant-design/icons';
import { HeroesFilter, Hero } from '../types/types';

const { Option } = Select;

interface FilterModalProps {
  visible: boolean;
  onClose: () => void;
  onApply: (filter: HeroesFilter) => void;
  heroes: Hero[];
  roles: string[];
  statuses: string[];
  initialFilter?: HeroesFilter;
}

const FilterModal: React.FC<FilterModalProps> = ({
  visible,
  onClose,
  onApply,
  heroes,
  roles,
  statuses,
  initialFilter = {}
}) => {
  const [form] = Form.useForm();
  const [filter, setFilter] = useState<HeroesFilter>(initialFilter);

  // Обновляем форму при изменении initialFilter
  useEffect(() => {
    setFilter(initialFilter);
    form.setFieldsValue(initialFilter);
  }, [initialFilter, form]);

  const handleApply = () => {
    onApply(filter);
    onClose();
  };

  const handleClear = () => {
    const emptyFilter = {};
    setFilter(emptyFilter);
    form.setFieldsValue(emptyFilter);
    onApply(emptyFilter);
  };

  const handleChange = (changedValues: any, allValues: any) => {
    setFilter(allValues);
  };

  return (
    <Modal
      title={
        <span>
          <FilterOutlined style={{ marginRight: 8 }} />
          Фильтр списка героев
        </span>
      }
      open={visible}
      onCancel={onClose}
      footer={[
        <Button key="clear" icon={<ClearOutlined />} onClick={handleClear}>
          Очистить
        </Button>,
        <Button key="apply" type="primary" onClick={handleApply}>
          Применить
        </Button>
      ]}
    >
      <Form
        form={form}
        layout="vertical"
        onValuesChange={handleChange}
        initialValues={filter}
      >
        <Form.Item name="heroId" label="Герой">
          <Select
            allowClear
            placeholder="Выберите героя"
            showSearch
            optionFilterProp="children"
          >
            {heroes.map(hero => (
              <Option key={hero.id} value={hero.id}>
                {hero.name}
              </Option>
            ))}
          </Select>
        </Form.Item>

        <Form.Item name="role" label="Роль">
          <Select allowClear placeholder="Выберите роль">
            {roles.map(role => (
              <Option key={role} value={role}>
                {role}
              </Option>
            ))}
          </Select>
        </Form.Item>

        <Form.Item name="status" label="Статус">
          <Select allowClear placeholder="Выберите статус">
            {statuses.map(status => (
              <Option key={status} value={status}>
                {status}
              </Option>
            ))}
          </Select>
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default FilterModal;