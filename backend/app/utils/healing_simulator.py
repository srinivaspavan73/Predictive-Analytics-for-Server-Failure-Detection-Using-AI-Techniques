import random
from datetime import datetime
from sqlalchemy.orm import Session
from app import crud

HEALING_ACTIONS = {
    "Hardware": [
        "Triggered supplementary cooling fan array.",
        "Initiated thread load-shedding migration to standby node.",
        "Capped CPU max frequency to reduce thermal strain."
    ],
    "Software": [
        "Cleared Redis page caching and flushed memory leak buffer.",
        "Gracefully restarted daemon worker processes to resolve RAM leak.",
        "Purged transaction WAL logs and rotated service journals."
    ],
    "Network": [
        "Recycled network interface controller (NIC) binding.",
        "Rerouted upstream traffic pathways via secondary BGP gateway.",
        "Cleared TCP connection backlogs and dropped dead socket connections."
    ]
}

def trigger_self_healing(db: Session, server_id: str, failure_type: str) -> str:
    """
    Simulates triggering a self-healing action based on the predicted failure type.
    Saves the execution history in the database.
    """
    if failure_type not in HEALING_ACTIONS or failure_type == "None":
        return None
        
    actions = HEALING_ACTIONS[failure_type]
    chosen_action = random.choice(actions)
    
    # Log the trigger in the DB
    crud.create_healing_log(
        db=db,
        server_id=server_id,
        action=chosen_action,
        status="Completed" # Simulated success
    )
    
    return f"[{failure_type} Auto-Correction] {chosen_action} executed successfully on {server_id}."
