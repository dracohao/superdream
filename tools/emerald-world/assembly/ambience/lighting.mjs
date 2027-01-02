// A submerged passage can have multiple warp events but no emerge link.
// Keep the painter's surface glints tied to the link alone.
export function underwaterIndoor({ connections, exits }) {
  return exits.length <= 1 && !connections.some((link) => link.direction === "emerge");
}

// The sky rim belongs to the summit. It shares the tower's lighting,
// but must not participate in the tower wall rules.
export function pacifidlogIndoor({ border }) {
  return border.some(
    ({ key }) => key === "Pacifidlog/513" || key === "Pacifidlog/638" || key === "Pacifidlog/705",
  );
}
