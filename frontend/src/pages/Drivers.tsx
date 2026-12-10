
import { useEffect, useState } from "react";
import { getAllDrivers, type Driver } from "../services/drivers";
import "./Drivers.css";

function Drivers() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDrivers() {
      try {
        const response = await getAllDrivers();
        setDrivers(response.data);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Unable to load drivers"
        );
      } finally {
        setLoading(false);
      }
    }

    loadDrivers();
  }, []);

  const filteredDrivers = drivers.filter((driver) => {
    const query = search.toLowerCase();

    return (
      driver.name.toLowerCase().includes(query) ||
      driver.email.toLowerCase().includes(query) ||
      driver.phone.includes(query) ||
      driver.license_number.toLowerCase().includes(query)
    );
  });

  return (
    <div className="drivers-page">
      <div className="drivers-heading">
        <div>
          <h1>Drivers Management</h1>
          <p>Manage and monitor all registered drivers.</p>
        </div>

        <div className="driver-total">
          <span>Total Drivers</span>
          <strong>{drivers.length}</strong>
        </div>
      </div>

      <div className="drivers-toolbar">
        <input
          type="search"
          placeholder="Search by name, email, phone or license..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>

      {loading && <p className="drivers-message">Loading drivers...</p>}

      {error && <p className="drivers-error">{error}</p>}

      {!loading && !error && (
        <div className="drivers-table-container">
          <table className="drivers-table">
            <thead>
              <tr>
                <th>Driver</th>
                <th>Email</th>
                <th>Phone</th>
                <th>License Number</th>
                <th>Registered On</th>
                <th>Role</th>
              </tr>
            </thead>

            <tbody>
              {filteredDrivers.map((driver) => (
                <tr key={driver.driver_id}>
                  <td>
                    <div className="driver-name">
                      <div className="driver-avatar">
                        {driver.name.charAt(0).toUpperCase()}
                      </div>
                      <strong>{driver.name}</strong>
                    </div>
                  </td>

                  <td>{driver.email}</td>
                  <td>{driver.phone}</td>
                  <td>{driver.license_number}</td>
                  <td>
                    {new Date(driver.created_at).toLocaleDateString()}
                  </td>
                  <td>
                    <span className="driver-role">{driver.role}</span>
                  </td>
                </tr>
              ))}

              {filteredDrivers.length === 0 && (
                <tr>
                  <td colSpan={6} className="drivers-empty">
                    No drivers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default Drivers;
