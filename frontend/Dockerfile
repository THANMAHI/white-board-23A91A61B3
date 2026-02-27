FROM node:18-alpine

WORKDIR /app

# Install dependencies first for caching
COPY package*.json ./
RUN npm install

# Copy the rest of the code
COPY . .

# Expose the React default port
EXPOSE 3000

# Start the dev server
CMD ["npm", "start"]