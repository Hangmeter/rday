# Этап 1: зависимости и сборка
FROM node:18-alpine AS deps

WORKDIR /app

# Копируем файлы зависимостей
COPY package*.json ./
COPY tsconfig.json ./

# # Если lock-файла нет, создаём его
# RUN if [ ! -f package-lock.json ]; then \
#       npm install --package-lock-only; \
#     fi

# # Устанавливаем зависимости
# RUN npm ci || npm install

RUN npm install

# Копируем исходный код
COPY src/ ./src/
COPY public/ ./public/

# Этап 2: разработка с hot-reload
FROM node:18-alpine AS dev

WORKDIR /app

# Копируем node_modules из этапа deps
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/package*.json ./
COPY --from=deps /app/tsconfig.json ./
COPY src/ ./src/
COPY public/ ./public/


# Порт для dev-сервера
EXPOSE 3000

# Запуск в режиме разработки с hot-reload
CMD ["npm", "start"]