import React from 'react'

interface LienPaiementProps {
  id: string
  titre: string
  urlLien: string
  onDelete?: (id: string) => void
  isEditable?: boolean
}

export default function LienPaiement({
  id,
  titre,
  urlLien,
  onDelete,
  isEditable = false,
}: LienPaiementProps) {
  return (
    <div className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center space-x-3">
        <div className="p-2 bg-indigo-50 text-indigo-600 rounded-md">
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
            />
          </svg>
        </div>
        <div>
          <h4 className="font-medium text-gray-900">{titre}</h4>
          <a
            href={urlLien}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-indigo-600 hover:underline break-all"
          >
            {urlLien}
          </a>
        </div>
      </div>

      {isEditable && onDelete && (
        <button
          onClick={() => onDelete(id)}
          className="text-red-600 hover:text-red-800 p-2 text-sm font-medium"
        >
          Supprimer
        </button>
      )}
    </div>
  )
}
