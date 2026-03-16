import { WebSocketServer } from 'ws';

/**
 * WebSocket Manager
 * Manages WebSocket connections and broadcasts real-time updates to clients
 */
class WebSocketManager {
  constructor(server, logger) {
    this.logger = logger;
    this.wss = new WebSocketServer({ server });
    this.clients = new Set();
    
    this.setupWebSocketServer();
  }

  /**
   * Set up WebSocket server event handlers
   */
  setupWebSocketServer() {
    this.wss.on('connection', (ws, req) => {
      const clientId = `${req.socket.remoteAddress}:${req.socket.remotePort}`;
      
      this.logger.info('WebSocket client connected', { clientId });
      this.clients.add(ws);

      // Send welcome message
      this.sendToClient(ws, {
        event: 'connected',
        message: 'Connected to TamperGuard WebSocket server',
        timestamp: Date.now()
      });

      // Handle client messages
      ws.on('message', (message) => {
        try {
          const data = JSON.parse(message);
          this.handleClientMessage(ws, data);
        } catch (error) {
          this.logger.error('Invalid WebSocket message', {
            error: error.message
          });
        }
      });

      // Handle client disconnection
      ws.on('close', () => {
        this.logger.info('WebSocket client disconnected', { clientId });
        this.clients.delete(ws);
      });

      // Handle errors
      ws.on('error', (error) => {
        this.logger.error('WebSocket client error', {
          clientId,
          error: error.message
        });
        this.clients.delete(ws);
      });
    });

    this.logger.info('WebSocket server initialized');
  }

  /**
   * Handle messages from clients
   */
  handleClientMessage(ws, data) {
    this.logger.debug('Received client message', { event: data.event });

    // Handle ping/pong for connection keep-alive
    if (data.event === 'ping') {
      this.sendToClient(ws, {
        event: 'pong',
        timestamp: Date.now()
      });
    }
  }

  /**
   * Broadcast message to all connected clients
   */
  broadcast(event, data) {
    const message = JSON.stringify({
      event,
      data,
      timestamp: Date.now()
    });

    let successCount = 0;
    let failureCount = 0;

    this.clients.forEach((client) => {
      if (client.readyState === 1) { // WebSocket.OPEN
        try {
          client.send(message);
          successCount++;
        } catch (error) {
          failureCount++;
          this.logger.error('Failed to send to client', {
            error: error.message
          });
          // Remove failed client
          this.clients.delete(client);
        }
      } else {
        // Remove disconnected client
        this.clients.delete(client);
      }
    });

    this.logger.debug('Broadcast completed', {
      event,
      successCount,
      failureCount,
      totalClients: this.clients.size
    });
  }

  /**
   * Send message to specific client
   */
  sendToClient(client, data) {
    if (client.readyState === 1) { // WebSocket.OPEN
      try {
        client.send(JSON.stringify(data));
      } catch (error) {
        this.logger.error('Failed to send to client', {
          error: error.message
        });
      }
    }
  }

  /**
   * Broadcast sensor data update
   */
  broadcastSensorData(reading, anomalyScore) {
    this.broadcast('sensorData', {
      reading,
      anomalyScore
    });
  }

  /**
   * Broadcast anomaly score update
   */
  broadcastAnomalyScore(anomalyScore) {
    this.broadcast('anomalyScore', anomalyScore);
  }

  /**
   * Broadcast alert
   */
  broadcastAlert(alert) {
    this.broadcast('alert', alert);
  }

  /**
   * Broadcast ESP32 connection status
   */
  broadcastConnectionStatus(status) {
    this.broadcast('connectionStatus', status);
  }

  /**
   * Get number of connected clients
   */
  getConnectionCount() {
    return this.clients.size;
  }

  /**
   * Close all connections and shut down server
   */
  shutdown() {
    this.logger.info('Shutting down WebSocket server');
    
    this.clients.forEach((client) => {
      try {
        client.close();
      } catch (error) {
        // Ignore errors during shutdown
      }
    });

    this.clients.clear();
    this.wss.close();
  }
}

export default WebSocketManager;
