/* eslint-disable */

function App() {
  const [route, setRoute] = React.useState({ view: 'catalog' });

  const product = route.productId ? PRODUCTS.find(p => p.id === route.productId) : null;

  return (
    <div className="pim">
      <TopBar onNav={setRoute}/>
      <Sidebar activeKey={route.view === 'catalog' ? 'catalog' : 'catalog'} onNav={setRoute}/>
      <main className="main">
        {route.view === 'catalog' && (
          <CatalogView onOpenProduct={(id) => setRoute({ view: 'detail', productId: id })}/>
        )}
        {route.view === 'detail' && product && (
          <DetailView
            product={product}
            onBack={() => setRoute({ view: 'catalog' })}
            onOpenManual={() => setRoute({ view: 'manual', productId: route.productId })}
          />
        )}
        {route.view === 'manual' && (
          <ManualView onBack={() => setRoute({ view: 'detail', productId: route.productId })}/>
        )}
      </main>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App/>);
