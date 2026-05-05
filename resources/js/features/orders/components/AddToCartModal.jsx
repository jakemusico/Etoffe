import React, { useState } from 'react';
import { X, Loader2, Minus, Plus } from 'lucide-react';
import './AddToCartModal.css';

export default function AddToCartModal({ product, onClose, onAdd }) {
    const [selectedInventoryId, setSelectedInventoryId] = useState(null);
    const [quantity, setQuantity] = useState(1);
    const [adding, setAdding] = useState(false);

    if (!product) return null;

    const inventories = product.inventories || [];
    const hasVariants = inventories.length > 0;

    const selectedInventory = inventories.find(inv => inv.inventory_id === selectedInventoryId);
    const currentStock = selectedInventory ? Number(selectedInventory.stock_quantity) : product.stock;

    const handleAdd = async () => {
        if (hasVariants && !selectedInventoryId) {
            alert('Please select an option');
            return;
        }

        setAdding(true);
        try {
            await onAdd({ inventory_id: hasVariants ? selectedInventoryId : null, quantity });
        } finally {
            setAdding(false);
        }
    };

    return (
        <div className="atc-modal-overlay" onClick={onClose}>
            <div className="atc-modal" onClick={e => e.stopPropagation()}>
                <button className="atc-close" onClick={onClose}><X size={24} /></button>
                
                <div className="atc-content">
                    <div className="atc-img-wrap">
                        {product.image ? (
                            <img src={`/storage/${product.image}`} alt={product.name} />
                        ) : (
                            <div className="atc-no-img">No Image</div>
                        )}
                    </div>
                    
                    <div className="atc-details">
                        <h2>{product.name}</h2>
                        <p className="atc-price">₱{Number(product.price || 0).toFixed(2)}</p>
                        <p className="atc-description">{product.description}</p>

                        {hasVariants && (
                            <div className="atc-sizes-section">
                                <h4>Select Option</h4>
                                <div className="atc-sizes-grid">
                                    {inventories.map(inv => {
                                        const stock = Number(inv.stock_quantity || 0);
                                        const isOutOfStock = stock <= 0;
                                        const label = `${inv.color ? inv.color.color_name + ' - ' : ''}${inv.size ? inv.size.size_name : ''}` || 'Default';
                                        
                                        return (
                                            <button
                                                key={inv.inventory_id}
                                                className={`atc-size-btn ${selectedInventoryId === inv.inventory_id ? 'selected' : ''} ${isOutOfStock ? 'out-of-stock' : ''}`}
                                                onClick={() => {
                                                    if (isOutOfStock) return;
                                                    setSelectedInventoryId(inv.inventory_id);
                                                    if (quantity > stock) {
                                                        setQuantity(Math.max(1, stock));
                                                    }
                                                }}
                                                disabled={isOutOfStock}
                                                title={isOutOfStock ? "Out of stock" : `${stock} available`}
                                            >
                                                {label}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        <div className="atc-qty-section">
                            <h4>Quantity</h4>
                            <div className="atc-qty-controls">
                                <button onClick={() => setQuantity(Math.max(1, quantity - 1))} disabled={quantity <= 1}>
                                    <Minus size={16} />
                                </button>
                                <span>{quantity}</span>
                                <button onClick={() => setQuantity(quantity + 1)} disabled={quantity >= currentStock || (hasVariants && !selectedInventoryId)}>
                                    <Plus size={16} />
                                </button>
                            </div>
                            <span className="atc-stock-info">
                                {selectedInventoryId ? `${currentStock} available in selected option` : `${product.stock} available overall`}
                            </span>
                        </div>

                        <button 
                            className="atc-submit-btn" 
                            onClick={handleAdd} 
                            disabled={adding || (hasVariants && !selectedInventoryId) || currentStock <= 0}
                        >
                            {adding ? <Loader2 className="atc-spinner" size={20} /> : 'Add to Cart'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
