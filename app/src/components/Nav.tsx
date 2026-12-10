import { NavLink } from 'react-router-dom';

/** Жолоочийн апп ба самбар хоёрын хоорондох энгийн навигаци. */
export function Nav() {
  const angi = ({ isActive }: { isActive: boolean }) => (isActive ? 'idevhtei' : undefined);
  return (
    <nav className="tab" aria-label="Үндсэн цэс">
      <NavLink to="/" end className={angi}>Жолооч</NavLink>
      <NavLink to="/samb" className={angi}>Самбар</NavLink>
    </nav>
  );
}
