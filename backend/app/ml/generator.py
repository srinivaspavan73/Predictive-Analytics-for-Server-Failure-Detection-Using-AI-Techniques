import os
import random
import pandas as pd
import numpy as np

def generate_synthetic_data(filepath="server_historical_metrics.csv", num_rows=12000):
    """
    Generates synthetic server metrics data.
    Simulates normal behavior, gradual degradation (memory leak),
    sudden hardware spikes (overheating), and network failure states.
    """
    print(f"Generating {num_rows} rows of synthetic server data...")
    
    np.random.seed(42)
    random.seed(42)
    
    # 5 simulated servers
    servers = ["SRV-01", "SRV-02", "SRV-03", "SRV-04", "SRV-05"]
    
    data = []
    
    # Let's divide rows evenly among servers
    rows_per_server = num_rows // len(servers)
    
    for server_id in servers:
        uptime = 24.0  # Start with 24 hours uptime
        
        # We will simulate states in blocks to capture time-series characteristics
        # States: 0 = Normal, 1 = Warning, 2 = Failure Imminent
        # Failure types: 0 = None, 1 = Hardware, 2 = Software, 3 = Network
        
        # We will generate sequences
        i = 0
        while i < rows_per_server:
            # Decide on a scenario block: Normal (80%), Mem Leak (7%), Overheat (7%), Network Issue (6%)
            scenario = random.choices(["normal", "mem_leak", "overheat", "network_issue"], weights=[0.80, 0.07, 0.07, 0.06])[0]
            
            if scenario == "normal":
                # Generate a block of normal operations (e.g., 50-100 steps)
                block_len = min(random.randint(50, 100), rows_per_server - i)
                for _ in range(block_len):
                    uptime += 0.083  # ~5 mins per step
                    cpu = float(np.random.normal(35, 8))
                    cpu = max(5.0, min(cpu, 70.0))
                    
                    ram = float(np.random.normal(45, 7))
                    ram = max(10.0, min(ram, 75.0))
                    
                    disk_io = float(np.random.normal(40, 12))
                    disk_io = max(1.0, min(disk_io, 120.0))
                    
                    latency = float(np.random.normal(15, 4))
                    latency = max(2.0, min(latency, 45.0))
                    
                    temp = float(np.random.normal(48, 4))
                    temp = max(35.0, min(temp, 62.0))
                    
                    errors = int(np.random.poisson(0.1))
                    errors = min(errors, 2)
                    
                    data.append({
                        "server_id": server_id,
                        "cpu_usage": round(cpu, 2),
                        "ram_usage": round(ram, 2),
                        "disk_io": round(disk_io, 2),
                        "network_latency": round(latency, 2),
                        "error_log_count": errors,
                        "temperature": round(temp, 2),
                        "uptime_hours": round(uptime, 2),
                        "state": 0,
                        "failure_type": 0
                    })
                i += block_len
                
            elif scenario == "mem_leak":
                # Gradual RAM increase (Warning -> Failure Imminent)
                block_len = min(random.randint(30, 60), rows_per_server - i)
                start_ram = random.uniform(40, 60)
                
                for step in range(block_len):
                    uptime += 0.083
                    # RAM increases steadily
                    ram = start_ram + (step / block_len) * 50.0 + random.uniform(-2, 2)
                    ram = max(10.0, min(ram, 99.8))
                    
                    # CPU rises slightly due to thrashing at the end
                    cpu_base = 35 + (step / block_len) * 30.0 if ram > 80 else 35
                    cpu = max(5.0, min(float(np.random.normal(cpu_base, 8)), 95.0))
                    
                    disk_io = max(1.0, min(float(np.random.normal(50 + (step / block_len) * 100.0, 15)), 300.0))
                    latency = max(2.0, min(float(np.random.normal(20, 5)), 60.0))
                    temp = max(35.0, min(float(np.random.normal(50 + (step / block_len) * 15.0, 3)), 80.0))
                    
                    # Errors spike towards the end (Out of Memory warnings)
                    if ram > 90:
                        errors = int(np.random.poisson(8.0))
                        state = 2
                        fail_type = 2  # Software
                    elif ram > 75:
                        errors = int(np.random.poisson(2.5))
                        state = 1
                        fail_type = 2  # Software
                    else:
                        errors = int(np.random.poisson(0.2))
                        state = 0
                        fail_type = 0
                    
                    data.append({
                        "server_id": server_id,
                        "cpu_usage": round(cpu, 2),
                        "ram_usage": round(ram, 2),
                        "disk_io": round(disk_io, 2),
                        "network_latency": round(latency, 2),
                        "error_log_count": errors,
                        "temperature": round(temp, 2),
                        "uptime_hours": round(uptime, 2),
                        "state": state,
                        "failure_type": fail_type
                    })
                i += block_len
                # After a failure state, simulate a server reboot
                uptime = 1.0  # Reset uptime
                
            elif scenario == "overheat":
                # CPU spike and temperature climb (Warning -> Failure Imminent)
                block_len = min(random.randint(20, 45), rows_per_server - i)
                for step in range(block_len):
                    uptime += 0.083
                    progress = step / block_len
                    
                    # CPU climbs to 98%
                    cpu = 40 + progress * 55 + random.uniform(-3, 3)
                    cpu = max(10.0, min(cpu, 100.0))
                    
                    # Temp climbs to 95°C
                    temp = 50 + progress * 45 + random.uniform(-2, 2)
                    temp = max(35.0, min(temp, 99.0))
                    
                    ram = max(10.0, min(float(np.random.normal(50, 8)), 80.0))
                    disk_io = max(1.0, min(float(np.random.normal(80 + progress * 200.0, 25)), 450.0))
                    latency = max(2.0, min(float(np.random.normal(15 + progress * 20.0, 4)), 100.0))
                    
                    # Errors start generating
                    if temp > 85 or cpu > 90:
                        errors = int(np.random.poisson(5.0))
                        state = 2
                        fail_type = 1  # Hardware (Overheating / HW degradation)
                    elif temp > 70 or cpu > 75:
                        errors = int(np.random.poisson(1.5))
                        state = 1
                        fail_type = 1  # Hardware
                    else:
                        errors = int(np.random.poisson(0.1))
                        state = 0
                        fail_type = 0
                        
                    data.append({
                        "server_id": server_id,
                        "cpu_usage": round(cpu, 2),
                        "ram_usage": round(ram, 2),
                        "disk_io": round(disk_io, 2),
                        "network_latency": round(latency, 2),
                        "error_log_count": errors,
                        "temperature": round(temp, 2),
                        "uptime_hours": round(uptime, 2),
                        "state": state,
                        "failure_type": fail_type
                    })
                i += block_len
                uptime = 1.0  # Reset uptime (simulated hardware replacement/reboot)
                
            elif scenario == "network_issue":
                # Network Latency spikes (Warning -> Failure Imminent)
                block_len = min(random.randint(20, 40), rows_per_server - i)
                for step in range(block_len):
                    uptime += 0.083
                    progress = step / block_len
                    
                    # Latency spikes to 800ms
                    latency = 20 + progress * 750 + random.uniform(-10, 10)
                    latency = max(5.0, min(latency, 1000.0))
                    
                    # CPU is normal or high due to connection handling retry storms
                    cpu = max(10.0, min(float(np.random.normal(40 + progress * 25, 7)), 90.0))
                    ram = max(10.0, min(float(np.random.normal(45, 6)), 80.0))
                    disk_io = max(1.0, min(float(np.random.normal(20, 8)), 100.0))
                    temp = max(35.0, min(float(np.random.normal(46, 3)), 65.0))
                    
                    # Error count spikes (TIMEOUT, Connection Refused)
                    if latency > 400:
                        errors = int(np.random.poisson(12.0))
                        state = 2
                        fail_type = 3  # Network
                    elif latency > 150:
                        errors = int(np.random.poisson(4.0))
                        state = 1
                        fail_type = 3  # Network
                    else:
                        errors = int(np.random.poisson(0.3))
                        state = 0
                        fail_type = 0
                        
                    data.append({
                        "server_id": server_id,
                        "cpu_usage": round(cpu, 2),
                        "ram_usage": round(ram, 2),
                        "disk_io": round(disk_io, 2),
                        "network_latency": round(latency, 2),
                        "error_log_count": errors,
                        "temperature": round(temp, 2),
                        "uptime_hours": round(uptime, 2),
                        "state": state,
                        "failure_type": fail_type
                    })
                i += block_len
                # Network problems resolve, no hardware reboot needed, uptime keeps counting
    
    df = pd.DataFrame(data)
    # Ensure correct columns order
    df = df[["server_id", "cpu_usage", "ram_usage", "disk_io", "network_latency", "error_log_count", "temperature", "uptime_hours", "state", "failure_type"]]
    
    # Save file
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    df.to_csv(filepath, index=False)
    print(f"Synthetic dataset saved to {filepath} successfully! Shape: {df.shape}")
    return df

if __name__ == "__main__":
    generate_synthetic_data()
