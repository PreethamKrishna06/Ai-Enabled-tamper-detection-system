import React from 'react';
import { useSensorData } from '../hooks/useSensorData';
import { Card } from '../components/Card';
import { Cpu } from 'lucide-react';

function Sensors() {
  const { sensorData } = useSensorData();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white font-mono flex items-center gap-2">
          <Cpu className="text-primary" />
          SENSORS
        </h1>
        <p className="text-gray-500 text-sm mt-1 font-mono">
          // DETAILED SENSOR MONITORING
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Weight Sensor */}
        <Card>
          <h3 className="text-gray-400 text-xs font-mono mb-4">WEIGHT SENSOR (HX711)</h3>
          <div className="space-y-4">
            <div>
              <p className="text-gray-500 text-sm mb-1">Current Weight</p>
              <p className="text-3xl font-bold text-white">
                {sensorData?.weight?.toFixed(2) || '---'} <span className="text-lg text-gray-500">grams</span>
              </p>
            </div>
          </div>
        </Card>

        {/* Hall Effect Sensor */}
        <Card>
          <h3 className="text-gray-400 text-xs font-mono mb-4">MAGNETIC SEAL (HALL EFFECT)</h3>
          <div className="space-y-4">
            <div>
              <p className="text-gray-500 text-sm mb-1">Seal Status</p>
              <p className={`text-3xl font-bold ${sensorData?.hall === 0 ? 'text-green-500' : 'text-red-500'}`}>
                {sensorData ? (sensorData.hall === 0 ? 'SEALED' : 'OPEN') : '---'}
              </p>
            </div>
            <div>
              <p className="text-gray-500 text-sm mb-1">Raw Value</p>
              <p className="text-xl text-white">{sensorData?.hall ?? '---'}</p>
            </div>
          </div>
        </Card>

        {/* Accelerometer */}
        <Card className="md:col-span-2">
          <h3 className="text-gray-400 text-xs font-mono mb-4">ACCELEROMETER (MPU6050)</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="text-red-500 font-mono">X AXIS</span>
                <span className="text-white font-mono">
                  {sensorData ? (sensorData.ax/16384).toFixed(3) : '---'} g
                </span>
              </div>
              <div className="h-2 bg-dark-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-red-500 rounded-full transition-all"
                  style={{
                    width: sensorData ? `${Math.min(100, Math.abs(sensorData.ax/16384) * 50)}%` : '0%'
                  }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="text-yellow-500 font-mono">Y AXIS</span>
                <span className="text-white font-mono">
                  {sensorData ? (sensorData.ay/16384).toFixed(3) : '---'} g
                </span>
              </div>
              <div className="h-2 bg-dark-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-yellow-500 rounded-full transition-all"
                  style={{
                    width: sensorData ? `${Math.min(100, Math.abs(sensorData.ay/16384) * 50)}%` : '0%'
                  }}
                />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs mb-2">
                <span className="text-blue-500 font-mono">Z AXIS</span>
                <span className="text-white font-mono">
                  {sensorData ? (sensorData.az/16384).toFixed(3) : '---'} g
                </span>
              </div>
              <div className="h-2 bg-dark-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-500 rounded-full transition-all"
                  style={{
                    width: sensorData ? `${Math.min(100, Math.abs(sensorData.az/16384) * 50)}%` : '0%'
                  }}
                />
              </div>
            </div>
          </div>
        </Card>

        {/* Tamper Flag */}
        <Card className="md:col-span-2">
          <h3 className="text-gray-400 text-xs font-mono mb-4">TAMPER DETECTION</h3>
          <div>
            <p className="text-gray-500 text-sm mb-1">Status</p>
            <p className={`text-3xl font-bold ${sensorData?.tamper === 'TAMPER' ? 'text-red-500' : 'text-green-500'}`}>
              {sensorData?.tamper || '---'}
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default Sensors;
