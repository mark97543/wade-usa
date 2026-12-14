/**
 * Rides directory (`/rides`) — work in progress.
 * Displays the entry point to create a ride (for approved riders) and will
 * host the searchable, state-filtered route card grid.
 */
import { useAuth } from "../../hooks/useAuth";
import { useNavigate } from "react-router-dom";

export default function Rides() {
    const navigate = useNavigate();
    const { canCreateThread } = useAuth();

    return (
        <div>
            <h1>Ride Page</h1>


            {canCreateThread ? <button onClick={() => navigate('/create-ride-slug')}>Create Ride</button> : ''}

        </div>
    )
}

//TODO: Add Search
//TODO: Add Filters
//TODO: Pull Rides