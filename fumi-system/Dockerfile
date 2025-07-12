FROM node:18-alpine

# 创建应用目录
WORKDIR /usr/src/app

# 安装依赖
COPY package*.json ./
RUN npm install

# 复制应用代码
COPY . .

# 确保数据目录存在
RUN mkdir -p data

# 初始化数据库
RUN npm run init-db

# 暴露端口
EXPOSE 3000

# 启动应用
CMD ["npm", "start"] 