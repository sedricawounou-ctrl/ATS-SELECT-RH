import React from 'react';
import { BadgeStatut, BadgePreselection } from '../ui/BadgeStatut';
import Link from 'next/link';

interface Candidature {
  id: string;
  nom_candidat: string;
  offre_titre: string;
  statut: 'À traiter' | 'Entretien' | 'Accepté' | 'Refusé';
  preselection: boolean;
  date_candidature: string;
}

interface TableauCandidaturesProps {
  candidatures: Candidature[];
}

export const TableauCandidatures = ({ candidatures }: TableauCandidaturesProps) => {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Candidat</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Offre</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Statut</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Présélection</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {candidatures.map((c) => (
            <tr key={c.id}>
              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{c.nom_candidat}</td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{c.offre_titre}</td>
              <td className="px-6 py-4 whitespace-nowrap"><BadgeStatut statut={c.statut} /></td>
              <td className="px-6 py-4 whitespace-nowrap"><BadgePreselection presel={c.preselection} /></td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{new Date(c.date_candidature).toLocaleDateString()}</td>
              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                <Link href={`/candidatures/${c.id}`} className="text-indigo-600 hover:text-indigo-900">Voir</Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
