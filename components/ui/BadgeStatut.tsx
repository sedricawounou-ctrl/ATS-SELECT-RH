import React from 'react';

type Statut = 'À traiter' | 'Entretien' | 'Accepté' | 'Refusé';

interface BadgeStatutProps {
  statut: Statut;
}

export const BadgeStatut = ({ statut }: BadgeStatutProps) => {
  const classes = {
    'À traiter': 'bg-gray-100 text-gray-800',
    'Entretien': 'bg-blue-100 text-blue-800',
    'Accepté': 'bg-green-100 text-green-800',
    'Refusé': 'bg-red-100 text-red-800',
  };

  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${classes[statut]}`}>
      {statut}
    </span>
  );
};

export const BadgePreselection = ({ presel }: { presel: boolean }) => {
  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium ${presel ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
      {presel ? 'Oui' : 'Non'}
    </span>
  );
};
