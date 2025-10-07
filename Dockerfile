FROM node:24-alpine

# ENV MONGO_DB_USERNAME=admin \
#     MONGO_DB_PASSWORD=password

# Create app directory
RUN mkdir -p /home/app

# Copy application code to the container
COPY ./app /home/app

# Set working directory
WORKDIR /home/app

RUN npm install

CMD ["npm", "start"]

