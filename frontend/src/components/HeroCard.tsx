import React, { useState, useEffect } from 'react';
import { Modal, Form, Input, Select, Button, Space, message } from 'antd';
import { SaveOutlined, CloseOutlined } from '@ant-design/icons';
import { Hero } from '../types/types';

const { Option } = Select;
const { TextArea } = Input;

interface HeroCardProps {
  visible: boolean;
  hero: Hero | null;
  roles: string[];
  statuses: string[];
  onClose: () => void;
  onSave: (updatedHero: Hero) => Promise<void>;
}

const HeroCard: React.FC<HeroCardProps> = ({
  visible,
  hero,
  roles,
  statuses,
  onClose,
  onSave
}) => {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  // Сбрасываем форму при открытии с новым героем
  useEffect(() => {
    if (hero && visible) {
      form.setFieldsValue({
        name: hero.name || '',
        surname: hero.surname || '',
        patronymic: hero.patronymic || '',
        role: hero.role || '',
        status: hero.status || '',
        comment: hero.comment || ''
      });
    } else {
      form.resetFields();
    }
  }, [hero, visible, form]);

  // Обработчик сохранения
  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      setSaving(true);
      
      const updatedHero: Hero = {
        ...hero!,
        name: values.name,
        surname: values.surname || '',
        patronymic: values.patronymic || '',
        role: values.role,
        status: values.status,
        comment: values.comment || ''
      };
      
      await onSave(updatedHero);
      message.success('Данные героя сохранены');
      onClose();
    } catch (error) {
      console.error('Ошибка сохранения:', error);
      message.error('Не удалось сохранить изменения');
    } finally {
      setSaving(false);
    }
  };

  // Обработчик отмены
  const handleCancel = () => {
    form.resetFields();
    onClose();
  };

  // Если герой не выбран, не показываем модалку
  if (!hero) return null;

  return (
    <Modal
      title={
        <span>
          Редактирование героя: {hero.name}
        </span>
      }
      open={visible}
      onCancel={handleCancel}
      footer={[
        <Button 
          key="cancel" 
          icon={<CloseOutlined />} 
          onClick={handleCancel}
        >
          Отмена
        </Button>,
        <Button 
          key="save" 
          type="primary" 
          icon={<SaveOutlined />} 
          onClick={handleSave}
          loading={saving}
        >
          Сохранить
        </Button>
      ]}
      width={600}
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{
          name: hero.name || '',
          surname: hero.surname || '',
          patronymic: hero.patronymic || '',
          role: hero.role || '',
          status: hero.status || '',
          comment: hero.comment || ''
        }}
      >
        <Form.Item
          name="name"
          label="Имя"
          rules={[{ required: true, message: 'Пожалуйста, введите имя' }]}
        >
          <Input placeholder="Введите имя" />
        </Form.Item>

        <Form.Item
          name="surname"
          label="Фамилия"
        >
          <Input placeholder="Введите фамилию" />
        </Form.Item>

        <Form.Item
          name="patronymic"
          label="Отчество"
        >
          <Input placeholder="Введите отчество" />
        </Form.Item>

        <Form.Item
          name="role"
          label="Роль"
          rules={[{ required: true, message: 'Пожалуйста, выберите роль' }]}
        >
          <Select placeholder="Выберите роль">
            {roles.map(role => (
              <Option key={role} value={role}>{role}</Option>
            ))}
          </Select>
        </Form.Item>

        <Form.Item
          name="status"
          label="Статус"
          rules={[{ required: true, message: 'Пожалуйста, выберите статус' }]}
        >
          <Select placeholder="Выберите статус">
            {statuses.map(status => (
              <Option key={status} value={status}>{status}</Option>
            ))}
          </Select>
        </Form.Item>

        <Form.Item
          name="comment"
          label="Комментарий"
        >
          <TextArea 
            rows={4} 
            placeholder="Введите комментарий"
          />
        </Form.Item>
      </Form>
    </Modal>
  );
};

export default HeroCard;