FROM node:18-alpine

WORKDIR /app

# Установим зависимости
COPY package*.json ./
RUN npm install

# Остальной код
COPY src/server.js .
# COPY public/ ./public/

# Для Prisma (если уже есть schema.prisma)
# RUN npx prisma generate || true

# Открываем порт
EXPOSE 3001

# Запускаем сервер
CMD ["npm", "start"]