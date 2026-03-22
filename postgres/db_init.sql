-- =====================================================
-- База данных: День Отмены
-- Описание: Реляционная модель мира новелл
-- Версия: 2.0 (приведено к целевой схеме данных)
-- =====================================================

-- Создание базы данных (раскомментируй, если нужно создать новую)
-- CREATE DATABASE rday_db;

-- Подключение к базе (выполняется отдельно)
-- \c rday_db;

-- Для повторного прогона в dev-среде
DROP TABLE IF EXISTS event_participants CASCADE;
DROP TABLE IF EXISTS relations CASCADE;
DROP TABLE IF EXISTS events CASCADE;
DROP TABLE IF EXISTS objects CASCADE;
DROP TABLE IF EXISTS heroes CASCADE;

-- =====================================================
-- 1. ТАБЛИЦА: ГЕРОИ (HEROES)
-- =====================================================

CREATE TABLE heroes (
    id VARCHAR(10) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    surname VARCHAR(100),
    patronymic VARCHAR(100),
    role VARCHAR(50),
    status VARCHAR(100),
    comment TEXT,
    birth_date DATE,
    death_date DATE,
    birth_place VARCHAR(200),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- 2. ТАБЛИЦА: ОБЪЕКТЫ (OBJECTS)
-- =====================================================

CREATE TABLE objects (
    id VARCHAR(10) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    type VARCHAR(50),
    fate TEXT,
    creator_owner VARCHAR(100),
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- 3. ТАБЛИЦА: СОБЫТИЯ (EVENTS)
-- =====================================================

CREATE TABLE events (
    id VARCHAR(10) PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    event_date DATE,
    event_year INTEGER,
    location VARCHAR(200),
    event_type VARCHAR(50) NOT NULL,

    -- Для передачи объектов
    object_id VARCHAR(10),
    from_hero_id VARCHAR(10),
    to_hero_id VARCHAR(10),
    transfer_condition VARCHAR(50),

    -- Для карьерных событий
    organization VARCHAR(200),
    position VARCHAR(100),
    career_start_date DATE,
    career_end_date DATE,
    is_current BOOLEAN,

    -- Для семейных связей
    parent_hero_id VARCHAR(10),
    child_hero_id VARCHAR(10),
    spouse_hero_id VARCHAR(10),

    -- Общие поля
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_events_object_id FOREIGN KEY (object_id) REFERENCES objects(id),
    CONSTRAINT fk_events_from_hero_id FOREIGN KEY (from_hero_id) REFERENCES heroes(id),
    CONSTRAINT fk_events_to_hero_id FOREIGN KEY (to_hero_id) REFERENCES heroes(id),
    CONSTRAINT fk_events_parent_hero_id FOREIGN KEY (parent_hero_id) REFERENCES heroes(id),
    CONSTRAINT fk_events_child_hero_id FOREIGN KEY (child_hero_id) REFERENCES heroes(id),
    CONSTRAINT fk_events_spouse_hero_id FOREIGN KEY (spouse_hero_id) REFERENCES heroes(id)
);

CREATE INDEX idx_events_event_type ON events(event_type);
CREATE INDEX idx_events_event_date ON events(event_date);
CREATE INDEX idx_events_from_hero_id ON events(from_hero_id);
CREATE INDEX idx_events_to_hero_id ON events(to_hero_id);
CREATE INDEX idx_events_object_id ON events(object_id);
CREATE INDEX idx_events_parent_hero_id ON events(parent_hero_id);
CREATE INDEX idx_events_child_hero_id ON events(child_hero_id);

-- =====================================================
-- 4. ТАБЛИЦА: УЧАСТНИКИ СОБЫТИЙ (EVENT_PARTICIPANTS)
-- =====================================================

CREATE TABLE event_participants (
    id SERIAL PRIMARY KEY,
    event_id VARCHAR(10) NOT NULL,
    hero_id VARCHAR(10),
    object_id VARCHAR(10),
    participation_role VARCHAR(50),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_event_participants_event_id FOREIGN KEY (event_id) REFERENCES events(id),
    CONSTRAINT fk_event_participants_hero_id FOREIGN KEY (hero_id) REFERENCES heroes(id),
    CONSTRAINT fk_event_participants_object_id FOREIGN KEY (object_id) REFERENCES objects(id),
    CONSTRAINT check_participant_type CHECK (
        (hero_id IS NOT NULL AND object_id IS NULL) OR
        (hero_id IS NULL AND object_id IS NOT NULL)
    )
);

CREATE INDEX idx_event_participants_event_id ON event_participants(event_id);
CREATE INDEX idx_event_participants_hero_id ON event_participants(hero_id);
CREATE INDEX idx_event_participants_object_id ON event_participants(object_id);

-- =====================================================
-- 5. ТАБЛИЦА: СВЯЗИ (RELATIONS)
-- =====================================================

CREATE TABLE relations (
    id SERIAL PRIMARY KEY,
    subject1_id VARCHAR(10) NOT NULL,
    subject2_id VARCHAR(10) NOT NULL,
    relation_type VARCHAR(50) NOT NULL,
    mediator_id VARCHAR(10),
    relation_year INTEGER,
    reason TEXT,
    novella VARCHAR(50),

    CONSTRAINT fk_relations_subject1_id FOREIGN KEY (subject1_id) REFERENCES heroes(id),
    CONSTRAINT fk_relations_subject2_id FOREIGN KEY (subject2_id) REFERENCES heroes(id),
    CONSTRAINT fk_relations_mediator_id FOREIGN KEY (mediator_id) REFERENCES heroes(id)
);

CREATE INDEX idx_relations_subject1 ON relations(subject1_id);
CREATE INDEX idx_relations_subject2 ON relations(subject2_id);
CREATE INDEX idx_relations_mediator ON relations(mediator_id);
CREATE INDEX idx_relations_year ON relations(relation_year);

-- =====================================================
-- 6. ТРИГГЕРЫ ДЛЯ АВТО-ОБНОВЛЕНИЯ updated_at
-- =====================================================

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_heroes_set_updated_at
BEFORE UPDATE ON heroes
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_objects_set_updated_at
BEFORE UPDATE ON objects
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_events_set_updated_at
BEFORE UPDATE ON events
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- =====================================================
-- КОММЕНТАРИИ
-- =====================================================

COMMENT ON DATABASE rday_db IS 'База данных мира новелл "День Отмены"';
COMMENT ON TABLE heroes IS 'Герои: физлица и ИИ-сущности';
COMMENT ON TABLE objects IS 'Объекты: артефакты, устройства, материалы';
COMMENT ON TABLE events IS 'События разных типов (передача, карьера, семья и др.)';
COMMENT ON TABLE event_participants IS 'Связь M:N между событиями и участниками (герой/объект)';
COMMENT ON TABLE relations IS 'Связи между героями';
